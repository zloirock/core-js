// Sibling plugins can replace positioned nodes or change them in place after our first visit.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { createChecker, scenarioSource } from '../polyfill-provider/harness.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { parseAsync, transformAsync, transformFromAstAsync, types: babelTypes } = requireBabel('@babel/core');
const { check, finish } = createChecker('sibling-claims');
const config = { configFile: false, babelrc: false, filename: 'widget.mjs' };
const options = { targets: { ie: 11 }, version: '4.0' };
const tmp = path.resolve(import.meta.dirname, '../transpiler-differential/tmp');
await fs.ensureDir(tmp);
const dir = await fs.mkdtemp(path.join(tmp, 'sibling-claims-'));

function editCall(kind, form, phase) {
  return ({ types: t }) => {
    function edit(at) {
      const original = at.node.callee;
      if (original.name !== 'marker' && original.property?.name !== 'marker') return;
      if (kind === 'static') {
        if (form === 'in-place') {
          original.object.name = 'Object';
          original.property.name = 'fromEntries';
        } else {
          const member = t.memberExpression(t.identifier('Object'), t.identifier('fromEntries'));
          if (form === 'inherited') t.inherits(member, original);
          at.get('callee').replaceWith(member);
        }
        return;
      }
      const value = kind === 'async' ? t.arrowFunctionExpression([], t.numericLiteral(7), true)
        : t.importExpression ? t.importExpression(t.stringLiteral('./widget.mjs')) : t.callExpression(t.import(), [t.stringLiteral('./widget.mjs')]);
      if (form === 'insert') {
        const declaration = t.variableDeclaration('const', [t.variableDeclarator(t.identifier('made'), value)]);
        at.getStatementParent().insertBefore(t.inherits(declaration, at.node));
        at.replaceWith(t.identifier('made'));
      } else at.replaceWith(t.inherits(value, at.node));
    }
    const visitor = { CallExpression: edit };
    return { visitor: phase === 'exit' ? { Program: { exit(at) { at.traverse(visitor); } } } : visitor };
  };
}

async function checkLowered(output, label, disabled) {
  const child = (await transformAsync(output, { ...config, plugins: [[requireBabel('@babel/plugin-transform-regenerator').default, { async: true }]] })).code;
  await fs.writeFile(path.join(dir, 'widget.mjs'), child);
  const file = path.join(dir, 'call.mjs');
  await fs.writeFile(file, "import { widget } from './widget.mjs'; export const r = await widget(); export const effects = [];");
  check(`${ label }/lowered`, await runInWorker(file, { stripGlobals: ['Promise'] }), disabled ? 'ERR|ReferenceError' : 'OK|7|[]');
}

// checkStage exercises a late ESM sibling after core-js. The reverse ESM order and
// the supported CommonJS order must work too. In the other CommonJS orders a
// sibling may arrive too late, but any injected reference must still be usable.
async function checkExitOrder(method) {
  const macro = editCall('static', 'inherited', 'exit');
  const corejs = [babelPlugin, { ...options, method }];
  const lower = requireBabel('@babel/plugin-transform-modules-commonjs').default;
  const input = "export const r = marker([['x', 3]]); export const effects = [];";
  for (const [name, plugins, required, extension] of [
    ['ESM before core-js', [macro, corejs], true, 'mjs'],
    ['CommonJS before core-js', [macro, corejs, lower], true, 'cjs'],
    ['CommonJS after core-js', [corejs, macro, lower], false, 'cjs'],
    ['after module transform', [corejs, lower, macro], false, 'cjs'],
  ]) {
    const { code } = await transformAsync(input, { ...config, plugins });
    const label = `${ name }/${ method }`;
    const injected = code.includes('from-entries');
    if (required) check(`${ label }/import`, injected, true);
    else check(`${ label }/lowered export`, code.includes('exports.r'), true);
    const file = path.join(dir, `macro.${ extension }`);
    await fs.writeFile(file, code);
    for (const strip of [false, true]) {
      check(
        `${ label }/strip ${ strip }`,
        await runInWorker(file, { strip, stripGlobals: [] }),
        required || injected || !strip ? 'OK|{"x":3}|[]' : 'ERR|TypeError',
      );
    }
  }
}

// The member and its children survive the macro. Only its binding changes.
async function checkExposedStatic(method) {
  const corejs = [babelPlugin, { ...options, method }];
  const macro = {
    visitor: {
      Program: {
        exit(program) {
          const fn = program.get('body.0');
          fn.get('params.0').remove();
          fn.scope.crawl();
        },
      },
    },
  };
  const input = `
    function read(Object) { return Object.fromEntries([['x', 3]]); }
    function local(Object) { return Object.fromEntries([]); }
    const user = { fromEntries() { return 'local'; } };
    export const r = [read(user), local(user)];
    export const effects = [];
  `;
  const file = path.join(dir, 'binding.mjs');
  for (const [name, plugins] of [['before', [macro, corejs]], ['after', [corejs, macro]], ['unchanged', [corejs]]]) {
    const { code } = await transformAsync(input, { ...config, plugins });
    check(`binding/${ method }/${ name }/import`, code.includes('from-entries'), name !== 'unchanged');
    await fs.writeFile(file, code);
    check(
      `binding/${ method }/${ name }/stripped`,
      await runInWorker(file, { stripGlobals: [] }),
      name === 'unchanged' ? 'OK|["local","local"]|[]' : 'OK|[{"x":3},"local"]|[]',
    );
  }
}

async function checkRemovedShadows(method) {
  const corejs = [babelPlugin, { ...options, method }];
  const macro = {
    visitor: {
      Program: {
        exit(program) {
          const read = program.get('body').find(at => at.isFunctionDeclaration() && at.node.id.name === 'read');
          read.get('body.body.0').remove();
          program.scope.crawl();
        },
      },
    },
  };
  for (const [name, fn, value, want] of [
    ['var', 'function read(input) { var Object = input; return () => Object.fromEntries([["x", 7]]); }', 'read({})()', '{"x":7}'],
    ['enum', 'function read() { enum Map { local } return Map; }', 'read().groupBy([7], String).get("7")', '[7]'],
    ['annex-b', 'function read() { { function Object() {} } return Object.fromEntries([["x", 7]]); }', 'read()', '{"x":7}'],
  ]) {
    const script = name === 'annex-b';
    const sourceType = script ? 'script' : 'module';
    const file = path.join(dir, script ? 'removed.cjs' : 'removed.mjs');
    const input = script ? `${ fn } module.exports = { r: ${ value }, effects: [] };` : `${ fn } export const r = ${ value }, effects = [];`;
    const opts = { ...config, filename: file, sourceType, parserOpts: { plugins: ['typescript'] } };
    const separate = await transformAsync(input, { ...opts, plugins: [macro] });
    // Reuse the standalone plugin instance with a sibling, in both orders.
    for (const [order, source, plugins] of [
      ['separate', separate.code, [corejs]],
      ['before', input, [macro, corejs]],
      ['after', input, [corejs, macro]],
    ]) {
      const { code } = await transformAsync(source, { ...opts, plugins });
      const imported = name === 'enum'
        ? method === 'usage-global' ? code.includes('es.map.group-by') : code.includes('actual/map/group-by')
        : code.includes('from-entries');
      check(`removed/${ name }/${ method }/${ order }/import`, imported, true);
      await fs.writeFile(file, code);
      check(`removed/${ name }/${ method }/${ order }/stripped`, await runInWorker(file, { sourceType, stripGlobals: [] }), `OK|${ want }|[]`);
    }
  }
  const source = `
    function read() { enum Array { local } return Array; }
    export const effects = [];
    const value = (({ from = (effects.push('default'), 'own'), ...rest } = Array) => typeof from)();
    export const r = [read.call(null).from([7]), value];
  `;
  const lower = ['parameters', 'destructuring', 'object-rest-spread'].map(name => requireBabel(`@babel/plugin-transform-${ name }`).default);
  const file = path.join(dir, 'lowered-read.mjs');
  const { code } = await transformAsync(source, { ...config, parserOpts: { plugins: ['typescript'] }, plugins: [corejs, macro, ...lower] });
  await fs.writeFile(file, code);
  check(
    `removed/${ method }/unrelated-lowered-default`,
    await runInWorker(file, { stripGlobals: [] }),
    method === 'usage-pure' ? 'OK|[[7],"string"]|["default"]' : 'OK|[[7],"function"]|[]',
  );
  if (method === 'usage-global') {
    const union = `
      function read(which) { var Map, Object; return which ? Map : Object; }
      const map = read.apply(null, [true]);
      const object = read(false);
      export const r = [map.groupBy([7], String).get('7'), object.fromEntries([['v', 9]])];
      export const effects = [];
    `;
    const output = await transformAsync(union, { ...config, plugins: [corejs, macro] });
    await fs.writeFile(file, output.code);
    check('removed/global/multiple-returned-constructors', await runInWorker(file, { stripGlobals: [] }), 'OK|[[7],{"v":9}]|[]');
  }
}

// A sibling that makes no edit must not add a scope-chain search for each unshadowed static.
async function checkUnshadowedLookupWork() {
  const { Scope } = requireBabel('@babel/traverse');
  const { getOwnBinding } = Scope.prototype;
  const corejs = [babelPlugin, { ...options, method: 'usage-global' }];
  const source = `export function f() { return () => () => { ${ 'Object.fromEntries([]);'.repeat(24) } }; }`;
  async function count(plugins) {
    let lookups = 0;
    Scope.prototype.getOwnBinding = function (name) {
      if (name === 'Object') lookups++;
      return getOwnBinding.call(this, name);
    };
    try {
      await transformAsync(source, { ...config, plugins });
      return lookups;
    } finally {
      Scope.prototype.getOwnBinding = getOwnBinding;
    }
  }
  const single = await count([corejs]);
  check('unshadowed binding counter is active', single > 0, true);
  check('unshadowed statics with sibling', await count([corejs, () => ({ visitor: {} })]) <= single, true);
}

// A live global in one method must not send the late member visitor through
// unrelated statements in the same class. A sibling can still add a use there.
async function checkLateMemberVisits() {
  const { NodePath } = requireBabel('@babel/traverse');
  const { traverse } = NodePath.prototype;
  const source = `class View {
    draw(rows) { ${ 'rows.local();'.repeat(40) } }
    keep(rows) { return Object.keys(rows); }
    added() { return marker([['x', 3]]); }
  }`;
  let visits = 0;
  let introduced = 0;
  NodePath.prototype.traverse = function (visitors, ...args) {
    const member = 'MemberExpression|OptionalMemberExpression';
    if (this.isProgram() && visitors.Statement && visitors.Identifier && typeof visitors[member] === 'function') {
      const visitMember = visitors[member];
      visitors = { ...visitors, [member](at) {
        if (at.node.property.name === 'local') visits++;
        else if (at.node.property.name === 'fromEntries') introduced++;
        return visitMember(at);
      } };
    }
    return traverse.call(this, visitors, ...args);
  };
  try {
    const { code } = await transformAsync(source, {
      ...config,
      plugins: [[babelPlugin, { ...options, method: 'usage-pure' }], editCall('static', 'fresh', 'visit')],
    });
    check('late member visit counter sees the introduced static', introduced > 0, true);
    check('late sweep skips unrelated members', visits, 0);
    check('late sweep serves the introduced static', code.includes('/object/from-entries'), true);
  } finally {
    NodePath.prototype.traverse = traverse;
  }
}

async function checkStage(phase) {
  for (const method of ['usage-global', 'usage-pure']) for (const form of ['inherited', 'in-place', 'fresh']) for (const disabled of [false, true]) {
    const input = `${ disabled ? '// core-js-disable-next-line\n' : '' }export const r = ${ form === 'in-place' ? 'macros.marker' : 'marker' }([['x', 3]]);`;
    const output = (await transformAsync(input, { ...config, plugins: [[babelPlugin, { ...options, method }], editCall('static', form, phase)] })).code;
    check(`${ phase }/${ method }/${ form }/disabled ${ disabled }/import`, output.includes('from-entries'), !disabled);
    const file = path.join(dir, 'record.mjs');
    await fs.writeFile(file, `${ output }\nexport const effects = [];`);
    check(
      `${ phase }/${ method }/${ form }/disabled ${ disabled }/value`,
      await runInWorker(file, { stripGlobals: [] }),
      disabled ? 'ERR|TypeError' : 'OK|{"x":3}|[]',
    );
  }
  for (const kind of ['async', 'dynamic']) for (const form of ['replace', 'insert']) for (const disabled of [false, true]) {
    const input = `${ disabled ? '// core-js-disable-next-line\n' : '' }export const widget = marker();`;
    const output = (await transformAsync(input, {
      ...config,
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }], editCall(kind, form, phase)],
    })).code;
    const label = `${ phase }/${ kind }/${ form }/disabled ${ disabled }`;
    check(`${ label }/Promise`, output.includes('es.promise.constructor'), !disabled);
    if (kind === 'async') await checkLowered(output, label, disabled);
  }
}

try {
  await checkUnshadowedLookupWork();
  await checkLateMemberVisits();
  for (const method of ['usage-global', 'usage-pure']) {
    await checkExitOrder(method);
    await checkExposedStatic(method);
    await checkRemovedShadows(method);
  }
  for (const phase of ['visit', 'exit']) await checkStage(phase);

  // `joinBodylessVarBlocks` also merges `loc`-less BlockStatements from `transformFromAstAsync`.
  for (const method of ['usage-global', 'usage-pure']) for (const withSibling of [false, true]) {
    const src = 'if (x) { var a = 1; var b = 2; }';
    const ast = await parseAsync(src, { ...config, sourceType: 'module' });
    babelTypes.traverseFast(ast, node => {
      node.loc = null;
      node.start = null;
      node.end = null;
    });
    const plugins = withSibling
      ? [() => ({ visitor: {} }), [babelPlugin, { ...options, method }]]
      : [[babelPlugin, { ...options, method }]];
    const { code } = await transformFromAstAsync(ast, src, { ...config, plugins, cloneInputAst: false });
    check(`locless-block/${ method }/sibling=${ withSibling }`, code.includes('var a = 1,'), true);
  }

  // Reused Program AST (`cloneInputAst: false`) must not retain stale `noTSParamProps` from an earlier pass.
  const secondSrc = scenarioSource('class C { constructor(public a: string) { a.at(0); } }');
  for (const method of ['usage-global', 'usage-pure']) {
    const firstSrc = '0;';
    const parseOpts = { ...config, filename: 'widget.ts', sourceType: 'module', parserOpts: { plugins: ['typescript'] } };
    const ast1 = await parseAsync(firstSrc, parseOpts);
    await transformFromAstAsync(ast1, firstSrc, { ...parseOpts, plugins: [[babelPlugin, { ...options, method }]], cloneInputAst: false });
    const ast2 = await parseAsync(secondSrc, parseOpts);
    ast1.program.body = ast2.program.body;
    const { code } = await transformFromAstAsync(ast1, secondSrc, { ...parseOpts, plugins: [[babelPlugin, { ...options, method }]], cloneInputAst: false });
    check(
      `reused-program-ts-param/${ method }`,
      method === 'usage-pure' ? code.includes('string/instance/at') : code.includes('es.string.at') && !code.includes('es.array.at'),
      true,
    );
  }

  // Reused Program AST (`cloneInputAst: false`) in Babel usage-global must not diverge from a
  // fresh transform after appending new writes with source positions.
  {
    const firstSrc = 'let y=[1];y.includes(1);';
    const editedSrc = scenarioSource('let y=[1];y.includes(1);y=[1];y.at(0);');
    const reuseConfig = {
      ...config,
      cloneInputAst: false,
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    };
    const ast = await parseAsync(firstSrc, config);
    await transformFromAstAsync(ast, firstSrc, reuseConfig);
    const full = await parseAsync(editedSrc, config);
    ast.program.body.push(...full.program.body.slice(2));
    const again = await transformFromAstAsync(ast, editedSrc, reuseConfig);
    const fresh = await transformAsync(editedSrc, {
      ...config,
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    });
    const freshArrayOnly = fresh.code.includes('es.array.at')
      && fresh.code.includes('es.array.includes')
      && !fresh.code.includes('es.string.at');
    check('reused-program-write-facts/fresh-array-only', freshArrayOnly, true);
    check('reused-program-write-facts/again-equals-fresh', again.code, fresh.code);
  }

  // Reused Program AST (`cloneInputAst: false`) with an added sibling plugin on the second pass,
  // `passPerPreset`, and `inherits` wrapper plugins must keep first-pass optimizations scoped
  // without altering pre-existing emitter sibling decisions.
  {
    function appendPlugin(nodes) {
      return () => ({ visitor: { Program(p) { p.pushContainer('body', nodes); } } });
    }
    function noopPlugin() {
      return { visitor: {} };
    }
    const tsSrc = scenarioSource('const a = [1];');
    const tsFullSrc = scenarioSource(
      'const a = [1];\nclass C { constructor(public a: string) { console.log(a.at(0)); } } new C("abc");',
    );
    const tsParseOpts = { ...config, filename: 'widget.ts', sourceType: 'module', parserOpts: { plugins: ['typescript'] } };
    for (const method of ['usage-global', 'usage-pure']) {
      const core = [babelPlugin, { ...options, method }];
      const ast = await parseAsync(tsSrc, tsParseOpts);
      await transformFromAstAsync(ast, tsSrc, { ...tsParseOpts, cloneInputAst: false, plugins: [core] });
      const tailNodes = (await parseAsync(tsFullSrc, tsParseOpts)).program.body.slice(1);
      const { code } = await transformFromAstAsync(ast, tsSrc, {
        ...tsParseOpts,
        cloneInputAst: false,
        plugins: [core, appendPlugin(tailNodes)],
      });
      const hasStringAt = method === 'usage-pure'
        ? code.includes('string/instance/at') && !code.includes('array/instance/at')
        : code.includes('es.string.at') && !code.includes('es.array.at');
      check(`reused-program-added-ts-sibling/${ method }`, hasStringAt, true);
    }

    const writeSrc = 'const z = 0;';
    const writeTail = 'class K { m() { return [1]; } } const k = new K(); k.m = () => "s"; console.log(k.m().at(0));';
    const writeFullSrc = `${ writeSrc }\n${ writeTail }`;
    for (const method of ['usage-global', 'usage-pure']) {
      const core = [babelPlugin, { ...options, method }];
      const ast = await parseAsync(writeSrc, config);
      await transformFromAstAsync(ast, writeSrc, { ...config, cloneInputAst: false, plugins: [core] });
      const tailNodes = (await parseAsync(writeFullSrc, config)).program.body.slice(1);
      const { code } = await transformFromAstAsync(ast, writeSrc, {
        ...config,
        cloneInputAst: false,
        plugins: [core, appendPlugin(tailNodes)],
      });
      const hasWriteAt = method === 'usage-pure'
        ? code.includes('/instance/at') && !code.includes('array/instance/at')
        : code.includes('es.array.at') && code.includes('es.string.at');
      check(`reused-program-added-class-write-sibling/${ method }`, hasWriteAt, true);

      const presetNodes = (await parseAsync(writeTail, config)).program.body;
      const presetResult = await transformAsync(writeSrc, {
        ...config,
        passPerPreset: true,
        presets: [() => ({ plugins: [core, appendPlugin(presetNodes)] }), () => ({ plugins: [noopPlugin] })],
      });
      const presetHasWriteAt = method === 'usage-pure'
        ? presetResult.code.includes('/instance/at') && !presetResult.code.includes('array/instance/at')
        : presetResult.code.includes('es.array.at') && presetResult.code.includes('es.string.at');
      check(`pass-per-preset-sibling-class-write/${ method }`, presetHasWriteAt, true);

      const inheritsNodes = (await parseAsync(writeTail, config)).program.body;
      function inheritsWrapper() {
        return {
          inherits: babelPlugin,
          visitor: { Program(p) { p.pushContainer('body', inheritsNodes); } },
        };
      }
      const inheritsResult = await transformAsync(writeSrc, {
        ...config,
        plugins: [[inheritsWrapper, { ...options, method }]],
      });
      const inheritsHasWriteAt = method === 'usage-pure'
        ? inheritsResult.code.includes('/instance/at') && !inheritsResult.code.includes('array/instance/at')
        : inheritsResult.code.includes('es.array.at') && inheritsResult.code.includes('es.string.at');
      check(`inherits-wrapper-class-write/${ method }`, inheritsHasWriteAt, true);

      const blockNodes = (await parseAsync('if (x) { var a = 1; var b = 2; }', config)).program.body;
      for (const node of blockNodes) {
        babelTypes.traverseFast(node, current => {
          delete current.start;
          delete current.end;
          delete current.loc;
        });
      }
      function inheritsBlockWrapper() {
        return {
          inherits: babelPlugin,
          visitor: { Program(p) { p.pushContainer('body', blockNodes); } },
        };
      }
      const blockResult = await transformAsync('var q = 1;', {
        ...config,
        plugins: [[inheritsBlockWrapper, { ...options, method }]],
      });
      check(`inherits-wrapper-locless-block/${ method }`, /if \(x\) var a = 1,\s*b = 2;/.test(blockResult.code), true);

      // Appending a class with an in-constructor `this.m = ...` write after a prior member read
      // must keep seeing the constructor write across macro, inherits, and passPerPreset wiring.
      const preCensusSrc = 'const O = { x: [1] }; O.x.at(0);';
      const thisWriteTail = 'class K { m() { return [1]; } constructor() { this.m = () => "s"; } } const k = new K(); console.log(k.m().at(0));';
      for (const [wire, buildConfig] of [
        ['macro', nodes => ({ plugins: [core, appendPlugin(nodes)] })],
        [
          'inherits',
          nodes => ({
            plugins: [[() => ({ inherits: babelPlugin, visitor: { Program(p) { p.pushContainer('body', nodes); } } }), { ...options, method }]],
          }),
        ],
        [
          'passPerPreset',
          nodes => ({
            passPerPreset: true,
            presets: [() => ({ plugins: [core, appendPlugin(nodes)] }), () => ({ plugins: [noopPlugin] })],
          }),
        ],
      ]) {
        const thisWriteNodes = (await parseAsync(`${ preCensusSrc }\n${ thisWriteTail }`, config)).program.body.slice(2);
        const thisWriteResult = await transformAsync(preCensusSrc, { ...config, ...buildConfig(thisWriteNodes) });
        const hasThisWriteAt = method === 'usage-pure'
          ? thisWriteResult.code.includes('actual/instance/at')
          : thisWriteResult.code.includes('es.array.at') && thisWriteResult.code.includes('es.string.at');
        check(`inserted-class-this-write/${ wire }/${ method }`, hasThisWriteAt, true);
      }

      // Mutating an already-read class in-place via `inherits` must match baseline narrowing
      // (both on the same method and on a sibling method of the same class).
      for (const [label, baseSrc] of [
        ['same-method', 'class K { m() { return [1]; } } new K().m().at(0);'],
        ['sibling-method', 'class K { direct() { return [1]; } m() { return [1]; } } new K().direct().at(0);'],
      ]) {
        const [ctor] = (await parseAsync('class Temp { constructor() { this.m = () => [2]; } }', config)).program.body[0].body.body;
        const callNodes = (await parseAsync(`${ baseSrc }\nconsole.log(new K().m().at(0));`, config)).program.body.slice(2);
        function mutateClassWrapper() {
          return {
            inherits: babelPlugin,
            visitor: {
              Program(p) {
                const cls = p.get('body').find(e => e.isClassDeclaration() && e.node.id?.name === 'K');
                cls.get('body').pushContainer('body', ctor);
                p.pushContainer('body', callNodes);
              },
            },
          };
        }
        const mutatedResult = await transformAsync(baseSrc, {
          ...config,
          plugins: [[mutateClassWrapper, { ...options, method }]],
        });
        const arrayOnly = method === 'usage-pure'
          ? mutatedResult.code.includes('array/instance/at') && !mutatedResult.code.includes('actual/instance/at')
          : mutatedResult.code.includes('es.array.at') && !mutatedResult.code.includes('es.string.at');
        check(`inherits-mutated-class-narrowing/${ label }/${ method }`, arrayOnly, true);
      }
    }

    const transformArrows = requireBabel('@babel/plugin-transform-arrow-functions').default;
    const deadImportSrc = 'export const load = Array.from ? null : () => import("./array-from-fallback.js");\n'
      + 'console.log(!!Object.getOwnPropertyDescriptor(globalThis, "Promise"));';
    const coreGlobal = [babelPlugin, { ...options, method: 'usage-global' }];
    const presetDeadResult = await transformAsync(deadImportSrc, {
      ...config,
      passPerPreset: true,
      presets: [() => ({ plugins: [coreGlobal] }), () => ({ plugins: [transformArrows] })],
    });
    check('pass-per-preset-dead-import-no-promise', presetDeadResult.code.includes('es.promise'), false);

    const deadAst = await parseAsync(deadImportSrc, config);
    await transformFromAstAsync(deadAst, deadImportSrc, {
      ...config,
      cloneInputAst: false,
      plugins: [coreGlobal],
    });
    const reusedDeadResult = await transformFromAstAsync(deadAst, deadImportSrc, {
      ...config,
      cloneInputAst: false,
      plugins: [coreGlobal, transformArrows],
    });
    check('reused-program-dead-import-no-promise', reusedDeadResult.code.includes('es.promise'), false);
  }

  // Sibling Program.exit mutating a constructor escape must not corrupt the source escape verdict.
  for (const [label, initial, replacement, expectsArrayOf] of [
    ['Array->Object', 'Array', 'Object', true],
    ['Object->Array', 'Object', 'Array', false],
  ]) {
    const src = `export const bag = { C: ${ initial } };\nclass X extends Array {}`;
    function mutator(api) {
      return {
        visitor: {
          Program: {
            exit(program) {
              program.get('body').find(p => p.isExportNamedDeclaration())
                .get('declaration.declarations.0.init.properties.0.value')
                .replaceWith(api.types.identifier(replacement));
              program.pushContainer('body', api.template.statement.ast('X.from([1]);'));
            },
          },
        },
      };
    }
    const { code } = await transformAsync(src, {
      ...config,
      plugins: [mutator, [babelPlugin, { ...options, method: 'usage-global' }]],
    });
    check(`exit-escape-mutation/${ label }`, code.includes('es.array.of'), expectsArrayOf);
  }

  // Sibling Program.exit renaming a member in a >=16-member class must invalidate indexed positions,
  // including when a parent class already defines the renamed member name.
  {
    const methods = Array.from({ length: 16 }, (_, i) => `m${ i }() { return [${ i }]; }`).join('\n');
    const src = `class Base { zz() { return [1]; } }\nclass C extends Base {\n${ methods }\n}\nconst c = new C();\nc.m0().at(0);\nc.m1().at(0);`;
    function renamer(api) {
      return {
        visitor: {
          Program: {
            exit(program) {
              const cls = program.get('body').find(p => p.isClassDeclaration() && p.node.id.name === 'C');
              const m5 = cls.get('body.body.5');
              m5.get('key').replaceWith(api.types.identifier('zz'));
              m5.get('body').replaceWith(api.template.statement.ast('{ return "s"; }'));
              program.pushContainer('body', api.template.statement.ast('c.zz().at(0);'));
              program.scope.crawl();
            },
          },
        },
      };
    }
    const { code } = await transformAsync(src, {
      ...config,
      plugins: [renamer, [babelPlugin, { ...options, method: 'usage-global' }]],
    });
    check('large-class-exit-rename/string-at', code.includes('es.string.at'), true);
    check('large-class-exit-rename/array-at', code.includes('es.array.at'), true);
  }

  // Pre-mutation destructure question reuse stays isolated from sibling Program.exit promotions,
  // dead defaults (`noteRenderRetiredWrites`), and selection receivers.
  {
    function promoter(api) {
      return {
        visitor: {
          Program: {
            exit(program) {
              program.pushContainer('body', api.template.statement.ast('const { from } = Array;'));
              program.pushContainer('body', api.template.statement.ast('use(Promise);'));
            },
          },
        },
      };
    }
    const { code: promoOut } = await transformAsync('new Promise(f);', {
      ...config,
      plugins: [promoter, [babelPlugin, { ...options, method: 'usage-pure' }]],
    });
    check('destructure-question/sibling-promote', promoOut.includes('/promise"') || promoOut.includes("/promise'"), true);
    const { code: retiredOut } = await transformAsync('let x; const { Map: { get } = (x = 0) } = globalThis; use(get);', {
      ...config,
      plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]],
    });
    check('destructure-question/retired-default', retiredOut.includes('/map/constructor'), true);
    const { code: selOut } = await transformAsync('const { from } = (c ? globalThis : self).Array; from("hi").at(-1);', {
      ...config,
      plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]],
    });
    check('destructure-question/selected-array-from', selOut.includes('/array/from'), true);
    const { code: declinedOut } = await transformAsync('if (cond) var { from, of } = (sideEffect(), Array);', {
      ...config,
      plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]],
    });
    check('destructure-question/declined-flat-plan', declinedOut.includes('/array/from') && declinedOut.includes('/array/of'), true);
  }

  // Dead conditional `void Promise` stays pruned and disabled leaked `[Map]` keeps its polyfills.
  {
    const { code: voidOut } = await transformAsync('const a = Array.from ? 0 : void Promise;', {
      ...config,
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    });
    check('dead-conditional/void-promise', voidOut.includes('es.promise.constructor'), false);
    for (const [label, src] of [
      ['leaked-array', '// core-js-disable-next-line\nconst M = [Map];\nuse(M);\nnew M[0]();'],
      ['spread-array', '// core-js-disable-next-line\nconst M = [...z, Map];\nuse(M);\nnew M[0]();'],
      ['exported-array', '// core-js-disable-next-line\nconst M = [Map];\nexport { M };\nnew M[0]();'],
    ]) {
      const { code: arrOut } = await transformAsync(src, {
        ...config,
        plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
      });
      check(`numeric-disabled-array/${ label }`, arrOut.includes('es.map.constructor'), true);
    }
  }
} finally {
  await fs.remove(dir);
}
finish();
