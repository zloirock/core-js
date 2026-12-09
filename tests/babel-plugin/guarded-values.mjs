// The residual value binding preserves source dialect, scope and the absent branch.
// Babel 7/8 and parser-preserved parentheses exercise the same provider decision.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import plugin from '../../packages/core-js-babel-plugin/index.js';
import createASTHelpers, { rangePreservingTypes } from '../../packages/core-js-babel-plugin/internals/babel-compat.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createChecker } from '../polyfill-provider/harness.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync, transformFromAstAsync } = requireBabel('@babel/core');
const traverse = requireBabel('@babel/traverse').default;
const t = rangePreservingTypes(requireBabel('@babel/types'));
const { check, checkTruthy, finish } = createChecker('guarded-values');
for (const [expression, accepted = true] of [
  ['globalThis.window?.self'],
  ['globalThis.window?.Array'],
  ['globalThis.window?.Map'],
  ['globalThis.window'],
  ['(globalThis.window?.self).Array'],
  ['globalThis.window?.[(effect(), "Array")]'],
  ['globalThis.window?.class', false],
  ['(globalThis.window?.class).name', false],
  ['globalThis.window?.await', false],
  ['globalThis.window?.static', false],
  ['globalThis.window?.["not-a-name"]', false],
]) for (const createParenthesizedExpressions of [false, true]) for (const cloned of [false, true]) {
  const options = { configFile: false, babelrc: false, ast: true, parserOpts: { createParenthesizedExpressions } };
  const source = `const value = ${ expression };`;
  const { ast } = await transformAsync(source, options);
  let anchor;
  traverse(ast, { VariableDeclarator(p) { if (p.node.id.name === 'value') anchor = p; } });
  const adapter = createBabelAdapter({ method: 'usage-pure' });
  const imports = [];
  const helpers = createASTHelpers(t, {
    getAdapter: () => adapter,
    resolvePureGlobalEntry: name => ['globalThis', 'self', 'Map'].includes(name) ? { entry: name, hintName: name } : null,
    injectPureGlobal(entry, name) { imports.push(entry); return t.identifier(`_${ name }`); },
  });
  const original = anchor.node.init;
  const before = JSON.stringify(original);
  const rendered = helpers.probedNavGuardValueNode(cloned ? t.cloneNode(original) : original, anchor);
  const label = `${ expression }/parens=${ createParenthesizedExpressions }/cloned=${ cloned }`;
  check(`${ label }/render`, !!rendered?.node, accepted);
  check(`${ label }/source remains pristine`, JSON.stringify(original), before);
  if (!accepted) {
    check(`${ label }/declined render has no imports`, imports.length, 0);
    continue;
  }
  checkTruthy(`${ label }/root import`, imports.includes('globalThis'));
  anchor.node.init = rendered.node;
  const { code } = await transformFromAstAsync(ast, source, options);
  // Parsing the print again also detects a canonical/host-node conversion mismatch.
  await transformAsync(code, options);
  for (const present of [false, true]) {
    function evaluate(body) {
      return runInNewContext(`this.self=this;this._self=this;this._globalThis=this;this._Map=Map;
        ${ present ? 'this.window=this;' : '' }
        let effects=0;function effect(){effects++;}
        (()=>{try{${ body };return JSON.stringify([typeof value,value===Array,value===Map,value===globalThis,effects]);}
        catch(error){return JSON.stringify([error.name,effects]);}})()`);
    }
    check(`${ label }/native/window=${ present }`, evaluate(code), evaluate(source));
  }
}
// A sibling can hand Babel a complete AST without source locations. The tested
// member is still the owner of its key, including when the root store is synthetic.
for (const expression of [
  '(prefix(), held = globalThis.window)?.[(key(), "Map")].missing',
  'delete globalThis.window?.[(key(), "Map")].missing',
]) {
  const source = `let held; export const result = ${ expression };`;
  const options = { filename: 'synthetic.mjs', configFile: false, babelrc: false };
  const { ast } = await transformAsync(source, { ...options, ast: true, code: false });
  t.removePropertiesDeep(ast);
  const { code } = await transformFromAstAsync(ast, source, {
    ...options,
    plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
  });
  const reparsed = (await transformAsync(code, { ...options, ast: true, code: false })).ast;
  const importNodes = reparsed.program.body.filter(item => item.type === 'ImportDeclaration');
  const imports = importNodes.map(item => item.source.value);
  checkTruthy(`${ expression }/served global`, imports.includes('@core-js/pure/actual/global-this'));
  checkTruthy(`${ expression }/served constructor`, imports.some(entry => entry.startsWith('@core-js/pure/actual/map')));
  const bindings = importNodes.map(item => {
    check(`${ expression }/single default import for ${ item.source.value }`, item.specifiers.length === 1 && item.specifiers[0].type === 'ImportDefaultSpecifier', true);
    const local = item.specifiers[0]?.local.name;
    const value = item.source.value === '@core-js/pure/actual/global-this' ? 'this'
      : item.source.value.startsWith('@core-js/pure/actual/map') ? 'Map' : null;
    checkTruthy(`${ expression }/recognized import ${ item.source.value }`, value !== null);
    return `const ${ local } = ${ value };`;
  }).join(' ');
  for (const present of [false, true]) {
    const body = code.replaceAll(/^import .*;$/gmu, '').replaceAll('export const result', 'const result');
    function evaluate(program, prelude) {
      return runInNewContext(`${ prelude } const calls = [];
        ${ present ? 'this.window = this;' : '' }
        function prefix() { calls.push('prefix'); }
        function key() { calls.push('key'); }
        ${ program }
        JSON.stringify([result, calls]);`);
    }
    check(`${ expression }/window=${ present }`, evaluate(body, bindings), evaluate(source.replace('export const', 'const'), ''));
  }
}
// The binding can receive an already-resolved claim whose stored receiver contains a live
// optional below plain members. Rehanging that receiver must not seal its optional subchain.
{
  const source = 'let held; const value = (held = globalThis.window?.self.Array.foo?.bar.baz)?.from([1]);';
  const options = { configFile: false, babelrc: false, ast: true };
  const { ast } = await transformAsync(source, options);
  let target;
  traverse(ast, { OptionalMemberExpression(p) { if (p.node.property.name === 'from') target = p; } });
  const adapter = createBabelAdapter({ method: 'usage-pure' });
  function resolve(name) {
    return ['self', 'globalThis'].includes(name) ? { entry: name, hintName: name } : null;
  }
  const helpers = createASTHelpers(t, {
    getAdapter: () => adapter,
    resolvePureGlobalEntry: resolve,
    injectPureGlobal: (entry, name) => t.identifier(`_${ name }`),
  });
  check('stored optional rehang/render', helpers.emitGuardedClaim({
    path: target,
    replacePath: target,
    id: t.identifier('_served'),
    sideEffects: [],
    receiverEffectCount: 0,
    guardObject: target.node.object,
    substituteGlobal: name => resolve(name) ? t.identifier(`_${ name }`) : null,
  }), true);
  const { code } = await transformFromAstAsync(ast, source, options);
  for (const present of [false, true]) for (const property of [false, true]) {
    function evaluate(body) {
      return runInNewContext(`this._globalThis = this; this.self = this; this._self = this;
        ${ present ? 'this.window = this;' : '' }
        const effects = []; const _served = a => { effects.push('call'); return a[0]; };
        Object.defineProperty(Array, 'foo', { get() { effects.push('get');
          return ${ property ? '{ bar: { baz: { from: _served } } }' : 'null' }; } });
        (() => { try { ${ body }
          return JSON.stringify([value, typeof held, effects]);
        } catch (error) { return JSON.stringify([error.name, effects]); } })();`);
    }
    check(`stored optional rehang/${ present }/${ property }`, evaluate(code), evaluate(source));
  }
}

finish();
