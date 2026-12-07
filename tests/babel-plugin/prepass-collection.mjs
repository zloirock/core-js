// The source collectors share a traversal, but aliases and realm-host rewrites still settle
// after import registration. Count pre() program walks and hold the ordering with runtime twins.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { createChecker, repeatsDefaultPass } from '../polyfill-provider/harness.mjs';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createPlugin from '../../packages/core-js-unplugin/internals/plugin.js';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformSync } = requireBabel('@babel/core');
const { NodePath } = requireBabel('@babel/traverse');
const { check, checkTruthy, checkDeep, finish } = createChecker('prepass-collection');
const OPTIONS = { version: '4.0', targets: { ie: 11 }, additionalPackages: ['core-js'] };
let insidePre = false;

// Count our phase, excluding Babel's own initial scope crawl (which differs in 7 and 8).
function observedPlugin(...args) {
  const definition = babelPlugin(...args);
  const { pre } = definition;
  definition.pre = function (...preArgs) {
    insidePre = true;
    try {
      return pre.apply(this, preArgs);
    } finally {
      insidePre = false;
    }
  };
  return definition;
}

function transform(code, method, extra = {}) {
  // eslint-disable-next-line node/no-sync -- the counted traversal window cannot yield
  return transformSync(code, {
    filename: '/prepass.mjs',
    configFile: false,
    babelrc: false,
    plugins: [[observedPlugin, { ...OPTIONS, method }]],
    ...extra,
  }).code;
}

for (const method of ['usage-global', 'usage-pure']) {
  for (const [label, source, maximum] of [
    ['plain', 'export const read = values => values.at(0);', 1],
    ['alias', 'const { Map: M } = globalThis; export const read = values => new M(values);', 2],
    ['mutation and alias', 'Array.from = shim; const { Map: M } = globalThis; export const read = values => [Array.from(values), new M(values)];', 2],
    ['split alias', 'let M; const read = values => new M(values); ({ Map: M } = globalThis), use(read);', 3],
  ]) {
    const original = NodePath.prototype.traverse;
    let walks = 0;
    NodePath.prototype.traverse = function (...args) {
      if (insidePre && this.node?.type === 'Program') walks++;
      return original.apply(this, args);
    };
    let output;
    try {
      output = transform(source, method);
    } finally {
      NodePath.prototype.traverse = original;
    }
    checkTruthy(`${ method }/${ label }/counted source walks`, walks > 0);
    checkTruthy(`${ method }/${ label }/no redundant program walk`, walks <= maximum, `${ walks } > ${ maximum }`);
    checkTruthy(`${ method }/${ label }/injection reached`, output.includes(method === 'usage-pure' ? '@core-js/pure/' : 'core-js/modules/'));
    check(`${ method }/${ label }/unobserved output`, output, transform(source, method));
  }
}

// Entry mode needs paths to move type arguments, but no scoped walk just to
// check a plain file for generator workarounds.
for (const [label, source, expected] of [
  ['plain JS', 'const value = fn;', 0],
  ['optional-chain tag', 'const value = (box?.method)`x`;', 0],
  ['sealed non-null call', 'const value = (box?.method)!();', 0],
  ['instantiated callee', 'const value = (box.method<string>)?.();', 1],
]) {
  const original = NodePath.prototype.traverse;
  let walks = 0;
  NodePath.prototype.traverse = function (visitors, ...args) {
    if (insidePre && this.node.type === 'Program' && visitors.TSInstantiationExpression) walks++;
    return original.call(this, visitors, ...args);
  };
  try {
    transform(source, 'entry-global', { parserOpts: { plugins: ['typescript'] } });
  } finally {
    NodePath.prototype.traverse = original;
  }
  check(`entry-global/${ label }/scoped instantiation walks`, walks, expected);
}

// Parameter-property decorators are native children on patched Babel versions.
const decoratedParameter = 'class C { constructor(@dec(Array.from(xs)) public x: number) {} }';
const decoratorOptions = { filename: '/decorator.ts', parserOpts: { plugins: ['typescript', 'decorators-legacy'] } };
let nativeDecoratorVisit = false;
transform(decoratedParameter, 'usage-pure', {
  ...decoratorOptions,
  plugins: [() => ({ visitor: { Decorator() { nativeDecoratorVisit = true; } } })],
});
// Core and traverse can resolve separate copies of @babel/types. Advertise the
// opposite visitor table through core while leaving the actual traversal intact.
function differentTypes(api, options) {
  const keys = { ...api.types.VISITOR_KEYS, TSParameterProperty: nativeDecoratorVisit ? ['parameter'] : ['decorators', 'parameter'] };
  const types = { ...api.types, VISITOR_KEYS: keys };
  return babelPlugin(Object.create(api, { types: { value: types } }), options);
}

for (const method of ['usage-global', 'usage-pure']) {
  let requeues = 0;
  const original = NodePath.prototype.requeue;
  NodePath.prototype.requeue = function (child, ...args) {
    if (this.node.type === 'TSParameterProperty' && child?.node.type === 'Decorator') requeues++;
    return original.call(this, child, ...args);
  };
  let code;
  try {
    code = transform(decoratedParameter, method, {
      ...decoratorOptions,
      plugins: [[differentTypes, { ...OPTIONS, method }]],
    });
  } finally {
    NodePath.prototype.requeue = original;
  }
  checkTruthy(`${ method }/decorator expression injects`, code.includes(method === 'usage-pure' ? '/array/from' : 'es.array.from'));
  check(`${ method }/requeue only without native traversal`, requeues > 0, !nativeDecoratorVisit);
}

// A runtime class evaluates its decorators. TypeScript erases the decorators of an ambient class or namespace.
const decorator = '@(register(Object.assign(Array, { from: patch })))';
for (const [declaration, needsFrom] of [
  [`${ decorator } class C {}`, false],
  [`${ decorator } class C { static value = Array.from([3]); }`, true],
  [`class C { constructor(${ decorator } private x: number) {} }`, false],
  [`if (flag) { class C { constructor(${ decorator } private x: number) {} } }`, true],
  ['@(register(flag && Object.assign(Array, { from: patch }))) class C {}', true],
  [`declare namespace N { ${ decorator } class C {} }`, true],
  [`declare class C { ${ decorator } field: number }`, true],
  [`class C { ${ decorator } declare field: number }`, false],
]) {
  const source = `${ declaration } Array.from([1]);`;
  const options = { ...OPTIONS, method: 'usage-pure' };
  const unplugin = createPlugin(options);
  for (const [host, emit] of [
    ['babel', code => transform(code, options.method, decoratorOptions)],
    ['unplugin', code => unplugin.transform(code, '/decorator.ts')?.code ?? code],
  ]) {
    if (repeatsDefaultPass(host)) continue;
    const first = emit(source);
    check(`${ host }/decorator install/${ declaration }`, first.includes('/array/from'), needsFrom);
    check(`${ host }/decorator install repeated/${ declaration }`, emit(first).includes('/array/from'), needsFrom);
  }
}

for (const [prefix, needsFrom] of [[';', false], ['sideEffect();', true]]) {
  const source = `${ prefix } for (const C of [Array, Map]) C.from = () => 81; Array.from('a');`;
  check(`babel/literal loop after ${ prefix }`, transform(source, 'usage-pure').includes('/array/from'), needsFrom);
  if (!repeatsDefaultPass('unplugin')) {
    const unplugin = createPlugin({ ...OPTIONS, method: 'usage-pure' });
    check(`unplugin/literal loop after ${ prefix }`, unplugin.transform(source, 'loop.mjs').code.includes('/array/from'), needsFrom);
  }
}

for (const [label, source] of [
  ['forward alias', 'function read() { return new M([[1, 2]]).size; } let M; ({ Map: M } = globalThis); read();'],
  ['split mutation and alias', 'function read() { return [Array.from(), new M().size]; } let M; Array.from = () => 7, ({ Map: M } = globalThis), read();'],
  ['prefix alias', "function read() { return new M().size; } let M; (({ Map: M } = globalThis), require)('core-js/modules/es.array.from'); read();"],
  ['prefix getter and alias', 'const log = []; const box = { get value() { log[log.length] = 1; return 0; } }; let M; '
    + "(({ Map: M } = globalThis), box.value, require)('core-js/modules/es.array.from'); [log, new M().size];"],
  ['realm selection', 'const { Map: M } = globalThis.window || globalThis; new M([[1, 2]]).size;'],
  ['shadowed alias', 'function run(globalThis) { const { Map: M } = globalThis; return new M().size; } run({ Map: class { size = 9; } });'],
  ['opted-out alias', '// core-js-disable-next-line\nconst { Map: M } = globalThis;\nnew M().size;'],
]) {
  function require(id) { return id.startsWith('core-js/modules/') ? undefined : requireBabel(id); }
  const native = runInNewContext(source, { require });
  for (const method of ['usage-global', 'usage-pure']) {
    const outputs = [['babel', transform(source, method, { filename: '/prepass.cjs', sourceType: 'script' })]];
    if (!repeatsDefaultPass('unplugin')) {
      outputs.push(['unplugin', createPlugin({ ...OPTIONS, method }).transform(source, '/prepass.cjs')?.code ?? source]);
    }
    for (const [host, code] of outputs) {
      checkDeep(`${ method }/${ label }/${ host }/runtime`, runInNewContext(code, { require }), native);
    }
  }
}

// A later optional-chain lowering must retain the method receiver, even without an entry
// import. Erasing TS first is the independent source oracle; lowering the plugin output is
// the pipeline that used to lose this when entry-global discarded its normalization.
{
  const source = 'const box = { read<T>(value: T) { return [this === box, value]; } }; (box.read<number>)?.(7);';
  const typescript = requireBabel('@babel/plugin-transform-typescript');
  const optional = requireBabel('@babel/plugin-transform-optional-chaining');
  function lower(code, plugins) {
    // eslint-disable-next-line node/no-sync -- synchronous pipeline oracle
    return transformSync(code, { configFile: false, babelrc: false, filename: '/prepass.ts', plugins }).code;
  }
  const native = runInNewContext(lower(source, [typescript]));
  checkDeep('optional instantiation/native receiver', native, [true, 7]);
  for (const method of ['entry-global', 'usage-global', 'usage-pure']) {
    checkDeep(
      `${ method }/optional instantiation/sibling lowering`,
      runInNewContext(lower(source, [[babelPlugin, { ...OPTIONS, method }], optional, typescript])),
      native,
    );
    const normalized = createPlugin({ ...OPTIONS, method }).transform(source, '/prepass.ts')?.code ?? source;
    checkDeep(`${ method }/optional instantiation/later lowering`, runInNewContext(lower(normalized, [optional, typescript])), native);
  }
}

finish();
