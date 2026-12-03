// A write through a returned value keeps the return's scope and invoker pairing on every pass.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { transformAsync, transformFromAstAsync } from '@babel/core';
import { parse as babelParse } from '@babel/parser';
import * as babelTypes from '@babel/types';
import spreadPlugin from '@babel/plugin-transform-spread';
import { createChecker } from './harness.mjs';
import plugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { collectPrePassSites as collectBabelPrePassSites, createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { collectPrePassSites, createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { collectFileCensus, moduleFormatReducer, resolveModuleFormat, unwrapRuntimeExpr } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { moduleDefaultSource, resolveInlineCalleeFunction } from '../../packages/core-js-polyfill-provider/detect-usage/resolve.js';
import {
  beginMutationPrePass,
  escapedCtorReferencesReducer,
  mutationShapesReducer,
  mutationSiteVisitors,
} from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';

const { check, runBoth, finish } = createChecker('mutation-return-channels');
const options = { method: 'usage-pure', version: '4.0', targets: { ie: 11 }, mode: 'full' };
const transforms = [
  [
    'babel',
    async (source, filename = 'input.mjs') => (await transformAsync(source, {
      filename,
      sourceType: filename === 'input.js' ? 'script' : 'module',
      configFile: false,
      babelrc: false,
      plugins: [[plugin, options]],
    })).code,
  ],
  [
    'unplugin',
    (source, filename = 'input.mjs') => {
      const pluginOptions = filename === 'input.js' ? { ...options, importStyle: 'require' } : options;
      return createUnplugin(pluginOptions).transform(source, filename)?.code ?? source;
    },
  ],
];
const rows = [];
for (const params of ['', 'ignored']) for (const [value, tail] of [
  ['Array', ''],
  ['[Array]', '[0]'],
  ['{ value: Array }', '.value'],
]) for (const call of [
  'pick()',
  'pick.call(null)',
  'pick.apply(null, args)',
  'Reflect.apply(pick, null, args)',
  'pick.bind(null)()',
  'pick``',
]) rows.push([
  `${ params || 'no params' }: ${ value }: ${ call }`,
  `function pick(${ params }) { return ${ value }; } ${ call }${ tail }.from = patched; Array.from([1]);`,
]);

for (const [value, tail] of [['value', ''], ['[value]', '[0]'], ['{ value }', '.value']]) {
  for (const prefix of [
    'import invoke from "@core-js/pure/actual/reflect/apply";',
    'const invoke = require("@core-js/pure/actual/reflect/apply");',
  ]) rows.push([
    `${ prefix }: ${ value }`,
    `${ prefix } function pick(value) { return ${ value }; } invoke(pick, null, [Array])${ tail }.from = patched; Array.from([1]);`,
  ]);
}
rows.push(
  [
    'definite argument inside a returned container',
    'function box(value) { return [value]; } box(Array)[0].from = patched; Array.from([1]);',
  ],
  [
    'selected argument inside a returned container',
    'function box(value) { return [value]; } box(flag ? Array : Object)[0].from = patched; Array.from([1]);',
    true,
  ],
  [
    'caller shadow does not capture a free return',
    'function pick() { return Array; } function run(Array) { pick.apply(null, []).from = patched; } run({}); Array.from([1]);',
  ],
  ['nested return keeps declaration scope', 'function pick() { return Array; } function next() { return pick(); }'
    + ' function run(Array) { next.call(null).from = patched; } run({}); Array.from([1]);'],
);
// Lowering block functions creates var initializers; mutation reachability keeps their possible return.
for (const [value, tail] of [['Array', ''], ['[Array]', '[0]'], ['{ value: Array }', '.value']]) {
  for (const call of ['pick.call(null)', 'pick.apply(null, [])', 'Reflect.apply(pick, null, [])']) {
    rows.push([`conditional var: ${ value }: ${ call }`, `try { var pick = function () { return ${ value }; };`
      + ` var install = function (Array) { ${ call }${ tail }.from = patched; }; install({}); } finally {}`
      + ' Array.from([1]);']);
  }
}
for (const [value, tail] of [['value', ''], ['[value]', '[0]'], ['{ value }', '.value']]) {
  rows.push([`conditional var parameter: ${ value }`, `try { var pick = function (value) { return ${ value }; };`
    + ` var install = function () { pick.call(null, Array)${ tail }.from = patched; }; install(); } finally {}`
    + ' Array.from([1]);']);
}
// Module lowering carries the same invoker in an interop wrapper's default slot.
for (const helper of ['_interopRequireDefault', '_interopRequireWildcard', '_interop_require_default', '_interop_require_wildcard']) {
  rows.push([`lowered invoker: ${ helper }`, `var invoke = ${ helper }(require("@core-js/pure/actual/reflect/apply"));`
    + ' function pick(value) { return { value }; } (0, invoke.default)(pick, null, [Array]).value.from = patched; Array.from([1]);']);
}
rows.push(['namespace invoker', 'import * as invoke from "@core-js/pure/actual/reflect/apply";'
  + ' function pick(value) { return value; } invoke.default(pick, null, [Array]).from = patched; Array.from([1]);']);
// The pure Reflect namespace binding invokes through its `apply` member like the entry does.
for (const [value, tail] of [['value', ''], ['[value]', '[0]'], ['{ value }', '.value']]) {
  rows.push([`Reflect namespace import: ${ value }`, 'import Reflect from "@core-js/pure/actual/reflect";'
    + ` function pick(value) { return ${ value }; } Reflect.apply(pick, null, [Array])${ tail }.from = patched; Array.from([1]);`]);
}
// Invoker identity follows aliases at their declarations, including the lowered default slot.
for (const [prefix, value] of [
  ['import invoke from "@core-js/pure/actual/reflect/apply";', 'invoke'],
  ['const invoke = require("@core-js/pure/actual/reflect/apply");', 'invoke'],
  ['var invoke = _interopRequireDefault(require("@core-js/pure/actual/reflect/apply"));', 'invoke.default'],
  ['import * as invoke from "@core-js/pure/actual/reflect/apply";', 'invoke.default'],
]) for (const aliases of [`const alias = ${ value };`, `const first = ${ value }; const next = first; const alias = next;`]) {
  rows.push([`invoker alias: ${ prefix }: ${ aliases }`, `${ prefix } ${ aliases } function pick(value) { return { value }; }`
    + ' function run(invoke) { alias(pick, null, [Array]).value.from = patched; } run({}); Array.from([1]);']);
}
for (const [label, source] of rows) runBoth(label, source, (parser, program, name) => {
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  const makeAdapter = parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter;
  const adapter = makeAdapter({ method: 'usage-pure' });
  const { mutated } = parser.name === 'babel'
    ? collectBabelPrePassSites(program, adapter, census)
    : collectPrePassSites({ ast: program.node, adapter, census, collectMutations: true });
  check(`${ name }: scoped slot`, mutated?.has('Array.from'), true);
  const coarse = makeAdapter({ method: 'usage-global', getMutationRoots: () => census.mutationRoots });
  check(`${ name }: gate covers slot`, coarse.isMutatedStaticSlot('Array', 'from'), true);
});

function checkGuardReceiver(label, source, expected) {
  runBoth(label, source, (parser, program, name) => {
    const { mutationRoots } = collectFileCensus(program.node, [mutationShapesReducer(), escapedCtorReferencesReducer()]);
    const makeAdapter = parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter;
    const adapter = makeAdapter({ method: 'usage-global', getMutationRoots: () => mutationRoots });
    const resolver = parser.makeResolver({ isMutatedStatic: adapter.isMutatedStaticSlot });
    const member = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'includes');
    check(name, resolver.toHint(resolver.resolvePropertyObjectType(member)), expected);
  });
}

// A returned namespace may be unknown to the global census while the property a write
// changes is still known. The resolver must distinguish a patched predicate from a sibling.
for (const [store, expected, constructor = 'Array', predicate = 'isArray'] of [
  ['owner().other = patched;', 'array'],
  ['external.isArray = patched;', 'array'],
  ['externalFactory().isArray = patched;', 'array'],
  ['Reflect.set(externalFactory(), "isArray", patched);', 'array'],
  ['const box = {}; Reflect.set(box, "isArray", patched);', 'array'],
  ['function fresh() { return {}; } Reflect.set(fresh(), "isArray", patched);', 'array'],
  ['const key = "set"; Reflect[key](owner(), "other", patched);', 'array'],
  ['const key = "set"; Reflect[key](owner(), "isArray", patched);', null],
  ['Array.hasParent = patched;', 'array'],
  ['Array.prototype.hasParent = patched;', 'array'],
  ['const C = Array; C.hasParent = patched;', 'array'],
  ['const P = Array.prototype; P.hasParent = patched;', 'array'],
  ['Array.other = patched; Number.isFinite = patched;', 'array'],
  ['Number.isFinite = patched;', 'number', 'Number', 'isInteger'],
  ['Number.isFinite = patched;', null, 'Number', 'isFinite'],
  ['Number.isArray = patched;', 'array'],
  ['const C = Array; (C.isArray as any) &&= patched;', null],
  ['const C: { isArray?: unknown } = {}; (C.isArray as any) &&= patched;', 'array'],
  ['function put(o, k) { o[k] = patched; } put(Array, "other");', 'array'],
  ['function put(o, k) { o[k] = patched; } put(Array, "isArray");', null],
  ['const box = { C: {} }; box.C = Array; function put(o) { o.isArray = patched; } put(box.C);', null],
  ['const box = { put(o) { o.isArray = patched; } }; if (flag) box.put = noop; box.put(Array);', null],
  ['let put = x => x; if (flag) put = (o, k, v) => { o[k] = v; }; put.call(null, Array, "isArray", patched);', null],
  ['let put = x => x; if (flag) put = (o, k, v) => { o[k] = v; }; put.call(null, foreign, "isArray", patched);', 'array'],
  ['const C = flag ? Array : globalThis; C.isArray = patched;', null],
  ['const { C } = { C: Array }; C.isArray = patched;', null],
  ['const { C } = { C: Array }; Reflect.set(C, "isArray", patched);', null],
  ['function put(C) { const api = { set: Reflect.set }; api.set(C, "isArray", patched); } put(Array);', null],
  ['function put(C) { const api = { save: Reflect.set as any }; api.save(C, "isArray", patched); } put(Array);', null],
  ['function put(C) { const api = { set: Reflect.set }; if (flag) api.set = () => false; api.set(C, "isArray", patched); } put(Array);', null],
  ['function put(C) { const api = { set: Reflect.set }; api.set = () => false; api.set(C, "isArray", patched); } put(Array);', 'array'],
  ['function put(C) { const api = { set: Reflect.set }; api.set(C, "isArray", patched); } put({});', 'array'],
  ['function put(C) { const api = { set: Reflect.set }; api.set(C, "other", patched); } put(Array);', 'array'],
  ['function patch(Number) { Number.isArray = patched; } patch(Array);', null],
  ['globalThis.Number = Array; Number.isArray = patched;', null],
  ['owner().isArray = patched;', null],
  ['owner()[key] = patched;', null],
  ['realm().Array = replacement;', null],
  ['realm().self = replacement;', null, 'self.Array'],
  ['Reflect.set(owner(), key, patched);', null],
  ['owner().other = patched;', 'error', 'RangeError', 'isError'],
  ['owner().other = patched; Error.isError = patched;', null, 'RangeError', 'isError'],
]) for (const receiver of [constructor, `globalThis.${ constructor }`]) {
  const source = `function owner() { return Array; } function realm() { return globalThis; } ${ store }
    function read(refs) { return ${ receiver }.${ predicate }(refs) && refs.includes(3); }`;
  checkGuardReceiver(`guard after ${ store } / ${ receiver }.${ predicate }`, source, expected);
}
for (const [slot, expected] of [['isFinite', null], ['other', 'string']]) {
  const source = `const N: NumberConstructor & { other?: () => boolean } = Number; N.${ slot } = () => true;
    function read(refs: string | string[]) { if (Number.isFinite(refs) || typeof refs === 'string') return refs.includes('a'); }`;
  checkGuardReceiver(`predicate in disjunction after N.${ slot }`, source, expected);
}
// The stored constructor reaches a mutation through the same function object only.
for (const [label, store, entry] of [
  ['one carrier', 'function C() {} C.prototype = Array; C.prototype.isArray = patch;', 'instance/includes'],
  [
    'saved outside the carrier scope',
    'const saved = Array; { function C() {} C.prototype = saved; C.prototype.isArray = patch; }',
    'instance/includes',
  ],
  ['namesakes', '{ function C() {} C.prototype = Array; } { function C() {} C.prototype.isArray = patch; }', 'array/instance/includes'],
]) for (const [host, transform] of transforms) {
  const output = await transform(`${ store } export function test(x) { return Array.isArray(x) && x.includes(1); }`);
  check(`${ host } / ${ label } / includes`, output.includes(`"@core-js/pure/full/${ entry }"`), true);
}
// A call on a value returned from another function is only a possible store if its
// callee can write. Keep the same argument in the positive and negative controls.
for (const [label, init, prelude, open, filename = 'input.cjs'] of [
  ['fresh exports', '(this && this.read) || function (x) { return x; }', '', false],
  ['classic receiver', '(this && this.read) || function (x) { return x; }', '', true, 'script.js'],
  ['populated exports', '(this && this.read) || function (x) { return x; }', 'this.read = Reflect.set;', true],
  ['separate pattern binding', '(this && this.read) || (x => x)', 'function other(obj, key) { const { [key]: read } = obj; return read; }', false],
  ['inert loader prefix', '(this && this.read) || (x => x)', '(0, require)("core-js/modules/es.object.to-string");', false],
  ['writer before load', '(this && this.read) || (x => x)', '(this.read = Reflect.set, require)("core-js/modules/es.object.to-string");', true],
  ['local alternatives', 'flag ? x => x : x => typeof x', '', false],
  ['externally written script binding', 'flag ? x => x : x => typeof x', 'function replace() { globalThis.read = Reflect.set; }', true, 'script.js'],
  ['argument writer', 'flag ? x => x : (object, key, value) => { object[key] = value; }', '', true],
  ['bound reader', 'flag ? Reflect.get.bind() : (object, key) => object[key]', '', false],
  ['export beside a bound reader', 'flag ? Reflect.get.bind() : (o, k) => o[k]', 'exports.copy = 1;', false],
  ['patched reader', 'flag ? Reflect.get.bind() : (object, key) => object[key]', 'Reflect.get = Reflect.set;', true],
  ['bound store', 'flag ? Object.assign.bind() : x => x', '', true],
]) runBoth(`helper ${ label }`, `${ prelude } var read = ${ init }; function keep(x) { return x; }
  function invoke(x) { var source = keep(x); read(source, "isArray", replacement); }`, (parser, path, name) => {
  const program = path.node;
  const { mutationRoots } = collectFileCensus(program, [
    moduleFormatReducer(moduleFormat => resolveModuleFormat({ id: filename, program, declaredSourceType: 'script', moduleFormat })),
    mutationShapesReducer(),
  ]);
  const create = parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter;
  const adapter = create({ method: 'usage-global', getMutationRoots: () => mutationRoots });
  check(`${ name }: no Array supplied`, adapter.isMutatedStaticSlot('Array', 'isArray', { typeGuard: true, path }), false);
  check(`${ name }: known static return`, adapter.isMutatedStaticSlot('Object', 'keys'), open);
});
// A second source can supply a writer even when the other assignment selects only readers.
for (const [label, uses] of [
  ['argument', 'function install(read) { read(target, "isArray", patch); } install(Reflect.set);'],
  ['destructured writer', 'function install(obj) { const { read } = obj; read(target, "isArray", patch); } install({ read: Reflect.set });'],
  ['assigned outer writer', '({ write: read } = { write: Reflect.set }); read(target, "isArray", patch);'],
  ['catch', 'try { throw Reflect.set; } catch (read) { read(target, "isArray", patch); }'],
  ['late function', 'read = (object, key, value) => { object[key] = value; }; read(target, "isArray", patch);'],
  ['declared loop head', 'for (var read of readers) {} read(target, "isArray", patch);'],
]) runBoth(`incoming helper / ${ label }`, `var read = flag ? x => x : function () {}; function keep(x) { return x; }
  const target = keep(Array); ${ uses }`, (parser, path, name) => {
  const { mutationRoots } = collectFileCensus(path.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
  const create = parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter;
  const adapter = create({ method: 'usage-global', getMutationRoots: () => mutationRoots });
  check(`${ name }: predicate may be replaced`, adapter.isMutatedStaticSlot('Array', 'isArray', { typeGuard: true, path }), true);
});
// Direct assignments already record their parent. Delete and update also record their
// member path; a target in a pattern or for-head still needs its own member visitor.
for (const [label, source, memberVisits, anchors, writesFrom = true] of [
  ['direct', 'Array.from; Array.from = value;', false, ['AssignmentExpression']],
  ['update', '++Array.from; Array.from--;', false, ['UpdateExpression', 'MemberExpression', 'UpdateExpression', 'MemberExpression']],
  ['delete', 'delete Array.from; void Array.from;', false, ['UnaryExpression', 'MemberExpression']],
  ['pattern', '({ value: Array.from } = source);', true],
  ['default', '[Array.from = fallback] = source;', true],
  ['rest', '[...Array.from] = source;', true],
  ['for-head', 'for (Array.from of source);', true],
  ['for-in', 'for (Array.from in source);', true],
  ['wrapped', '(Array.from as any) = value;', true],
  ['bindings', 'const { [Array.from]: [a = Array.from], ...rest } = source; Array.of = patch;', false, ['AssignmentExpression'], false],
  ['parameters and catch', 'function f({ a: [b] }) { try {} catch ({ message }) {} } Array.of = patch;', false, ['AssignmentExpression'], false],
  ['read-only slots', 'let a, rest; ({ [Array.from]: [a = Array.from], ...rest } = source);', false, ['AssignmentExpression'], false],
  ['loop bindings', 'for (const { a: [v] } of source) {} Array.of = patch;', false, ['ForOfStatement', 'AssignmentExpression'], false],
  ['write in binding default', 'const [v = (Array.from = patch)] = source;', false, ['AssignmentExpression']],
  ['nested default target', '({ a: [, { b: Array.from = fallback }] } = source);', true],
  ['wrapped property target', '({ a: ((Array.from as any)!) } = source);', true],
  ['nested wrapped rest target', 'for ([, { ...((Array.from as any)!) }] of source) {}', true],
  ['wrapped loop target', 'for (((Array.from as any)!) in source) {}', true],
  ['nested target in a binding default', 'function f([v = ([Array.from] = source)]) {}', true],
]) runBoth(`mutation member visits: ${ label }`, source, (parser, program, name) => {
  const census = collectFileCensus(program.node, [mutationShapesReducer()]);
  const babel = parser.name === 'babel';
  const calls = [];
  const visitors = mutationSiteVisitors(path => { calls.push(path.node.type); }, census.needsMemberMutationVisitor, babel);
  check(`${ name }: register member visitor`, 'MemberExpression' in visitors, memberVisits);
  if (anchors) {
    program.traverse(visitors);
    check(`${ name }: write anchors`, calls.join(','), anchors.join(','));
  }
  const adapter = (babel ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const { mutated } = babel ? collectBabelPrePassSites(program, adapter, census)
    : collectPrePassSites({ ast: program.node, adapter, census, collectMutations: true });
  check(`${ name }: scoped slot`, mutated.has('Array.from'), writesFrom);
});
// A failed call cannot patch a return, including an alias that captured undefined earlier.
const unavailableCallees = [
  'try { pick().from = patched; } catch {} var pick = function () { return Array; };',
  'var alias = pick; var pick = function () { return Array; }; try { alias().from = patched; } catch {}',
  'var alias = pick; var pick = function () { return Array; }; function run() { alias().from = patched; } try { run(); } catch {}',
];
for (const [emitter, transform] of transforms) {
  for (const [index, source] of unavailableCallees.entries()) {
    let output = `${ source } Array.from([1]);`;
    for (let pass = 1; pass <= 2; pass++) {
      output = await transform(output);
      check(`${ emitter }: unavailable callee ${ index }: pass ${ pass }`, output.includes('/array/from'), true);
    }
  }

  check(`${ emitter }: untouched static is injected`, (await transform('Array.from([1]);')).includes('/array/from'), true);
  // Wrapper statics stay native regardless of when the container is handed out.
  for (const [label, source, expected, entry = 'from'] of [
    ['later handout', 'const source = [Array]; const [{ from }] = source; use(source); from([1]);', false],
    ['earlier handout', 'const source = [Array]; use(source); const [{ from }] = source; from([1]);', false],
    [
      'selected container identity',
      'const source = [Array]; function read([{ from, ...rest }]) { return from([1]); } read(source);'
        + ' const [{ of }] = source; of(2);',
      false,
      'of',
    ],
    [
      'selected leaf can replace a deeper slot',
      'const source = [{ w: Array }]; function install([held]) { held.w = {}; } install(source);'
        + ' const [{ w: { from } }] = source; from([1]);',
      false,
    ],
    [
      'arguments retains the container',
      'const source = [Array]; function install([{}]) { arguments[0][0] = {}; } install(source);'
        + ' const [{ from }] = source; from([1]);',
      false,
    ],
  ]) check(`${ emitter }: container read ${ label }`, (await transform(source)).includes(`/array/${ entry }`), expected);
  // A write to one of two owners leaves the other eligible for a fallback.
  for (const [label, source, needsFallback = false] of rows) {
    let output = source;
    for (let pass = 1; pass <= 2; pass++) {
      output = await transform(output);
      check(`${ emitter }: pass ${ pass }: ${ label }`, output.includes('/array/from'), needsFallback);
    }
  }
  // An unknown actual argument is not the free global sharing the parameter's spelling.
  check(
    `${ emitter }: opaque parameter stays unknown`,
    (await transform('function pick(Array) { return Array; } pick.apply(null, args).from = patched; Array.from([1]);'))
      .includes('/array/from'),
    true,
  );
  for (const shadow of [
    'function invoke() { return {}; }',
    'const invoke = () => ({});',
  ]) {
    const source = 'import invoke from "@core-js/pure/actual/reflect/apply"; function pick(value) { return value; }'
      + ` { ${ shadow } invoke(pick, null, [Array]).from = patched; } Array.from([1]);`;
    const first = await transform(source);
    check(`${ emitter }: local invoker shadow: ${ shadow }`, first.includes('/array/from'), true);
    check(`${ emitter }: invoker shadow survives pass 2: ${ shadow }`, (await transform(first)).includes('/array/from'), true);
  }
  // Real Babel 8.1.3 `@babel/plugin-transform-spread` output (`_callSpread` helper) across both emitters and passes.
  for (const [label, source, expectPure, keepCall] of [
    [
      'Babel spread lowering: call-returned spread parameter mutation',
      'let n = 0; function pick(a, b) { return b; } pick(...[++n, Array]).from = patched; Array.from([1]);',
      false,
      true,
    ],
    [
      'Babel spread lowering: method-returned spread parameter mutation',
      'let n = 0; const box = { pick(a, b) { return b; } }; box.pick(...[++n, Array]).from = patched; Array.from([1]);',
      false,
      true,
    ],
    ...['function unrelated(box) { return box; }', 'void box.pick;'].map(extra => [
      `Babel spread lowering: independent reference ${ extra }`,
      `let n = 0; const box = { pick(a, b) { return b; } }; box.pick(...[++n, Array]).from = patched; Array.from([1]); ${ extra }`,
      false,
      true,
    ]),
    [
      'Babel spread lowering: call-returned spread parameter read keeps _callSpread call and polyfills',
      'let n = 0; function pick(a, b) { return b; } pick(...[++n, Array]).from([1]);',
      true,
      true,
    ],
    [
      'Babel spread lowering: Object.defineProperty spread mutation',
      'let n = 0; Object.defineProperty(...[Array, (++n, "from"), { value: patched }]); Array.from([1]);',
      false,
      true,
    ],
    [
      'Babel spread lowering: Reflect.set spread mutation',
      'let n = 0; Reflect.set(...[Array, (++n, "from"), patched]); Array.from([1]);',
      false,
      true,
    ],
  ]) {
    const lowered = (await transformAsync(source, {
      filename: 'input.mjs',
      configFile: false,
      babelrc: false,
      plugins: [spreadPlugin],
    })).code;
    check(`${ emitter }: ${ label } lowered with _callSpread`, lowered.includes('function _callSpread('), true);
    const first = await transform(lowered);
    const second = await transform(first);
    check(`${ emitter }: ${ label }`, first.includes('/array/from'), expectPure);
    check(`${ emitter }: ${ label } survives pass 2`, second.includes('/array/from'), expectPure);
    if (keepCall) check(`${ emitter }: ${ label } preserves _callSpread`, /(?<!function\s)_callSpread\(/.test(first) && first.includes('++n'), true);
  }
  // The receiver and the extracted method have opposite names in two independent scopes.
  for (const [use, full] of [
    ['', false],
    ['expose(fn);', false],
    ['expose(owner);', true],
    ['fn.label = 1;', false],
    ['fn.bind = capture;', true],
    ['const alias = fn; alias.bind = capture;', true],
  ]) {
    const source = `function forward(fn, receiver, args) { return fn.apply(receiver, args); }
      function first() {
        const owner = { init() {}, use(C) {} }; const fn = owner.init;
        ${ use } fn.bind(owner)(); const use = owner.use; use.call(owner, Map);
      }
      function second() {
        const fn = { init() {}, use(C) {} }; const owner = fn.init;
        forward(owner, fn, []); const use = fn.use; use.call(fn, Map);
      }
      first(); second(); export const map = new Map();`;
    const output = await transform(source);
    const entry = /@core-js\/pure\/full\/map(?:\/constructor)?/.exec(output)?.[0];
    check(`${ emitter }: borrowed namesakes, ${ use }`, entry, full ? '@core-js/pure/full/map' : '@core-js/pure/full/map/constructor');
  }
  const forward = 'function forward(fn, receiver, args) { return fn.apply(receiver, args); }';
  const decorated = 'export const before = Array.from([1]); (Array.from) = decorate(Array.from); export const after = Array.from([2]);';
  const store = await transform(decorated);
  check(`${ emitter }: one completed assignment is recorded once`, store.match(/_Array\$fromWritten\s*=\s*true/gu)?.length, 1);
  const borrow = 'const owner = { init() {}, use(C) {} }; const init = owner.init;'
    + ' forward(init, owner, []); const use = owner.use; use.call(owner, Map); return new Map();';
  for (const call of [
    'forward(init, owner, [])',
    'forward.call(null, init, owner, [])',
    'forward.apply(null, [init, owner, []])',
    'forward.bind(null)(init, owner, [])',
    'Reflect.apply(forward, null, [init, owner, []])',
  ]) {
    const body = borrow.replace('forward(init, owner, [])', call);
    check(`${ emitter }: closed ${ call }`, (await transform(`${ forward } export function run() { ${ body } }`)).includes('/full/map/constructor'), true);
  }
  for (const [label, filename, source, full] of [
    ['public script forwarder', 'input.js', `${ forward } function run() { ${ borrow } } run();`, true],
    ['private script forwarder', 'input.js', `function run() { ${ forward } ${ borrow } } run();`, false],
    [
      'file var and local namesake',
      'input.mjs',
      `var owner = { init() {} }; const top = owner.init; top.call(owner); ${ forward } export function run() { ${ borrow } }`,
      false,
    ],
  ]) {
    const output = await transform(source, filename);
    check(`${ emitter }: ${ label }`, /\/full\/map["']/.test(output), full);
    check(`${ emitter }: ${ label } constructor`, output.includes('/full/map/constructor'), !full);
  }
  // Hoisted `_callSpread` channels, side-effect preservation, detached comma bind, and stored-array fixes.
  for (const [label, source, expectPure] of [
    [
      'hoisted _callSpread inside function body',
      'function run() { pick_call(pick, void 0, [1, Array]).from = patched; Array.from([1]);'
        + ' function pick_call(a, e, l) { return a.apply(e, l); } } function pick(a, b) { return b; }',
      false,
    ],
    [
      'hoisted _callSpread in StaticBlock',
      'function pick(a, b) { return b; } class C { static {'
        + ' _callSpread(pick, void 0, [1, Array]).from = patched; Array.from([1]);'
        + ' function _callSpread(a, e, l) { return a.apply(e, l); } } }',
      false,
    ],
    [
      'hoisted _callSpread shadowed by inner binding',
      'function _callSpread(a, e, l) { return a.apply(e, l); } function pick(a, b) { return b; }'
        + ' { const _callSpread = () => ({}); _callSpread(pick, void 0, [1, Array]).from = patched; } Array.from([1]);',
      true,
    ],
    [
      'hoisted _callSpread with opaque apply list keeps call and polyfills',
      'function _callSpread(a, e, l) { return a.apply(e, l); } function f() { return Array; }'
        + ' _callSpread(f, null, args).from([1]);',
      true,
    ],
    [
      'later write to stored Reflect.set spread array does not suppress earlier Array.from ponyfill',
      'const args = [{}, "from", patched]; Reflect.set(...args); Array.from([1]); args[0] = Array;',
      true,
    ],
    [
      'Reflect.assign(...args) with mutated stored array does not crash',
      'Reflect.assign = Object.assign; const args = [{}, {}]; args.push({ x: 1 }); Reflect.assign(...args); Array.from([1]);',
      true,
    ],
    [
      'mutated Function.prototype.apply declines _callSpread mutator and keeps polyfill',
      'function _callSpread(a, e, l) { return a.apply(e, l); } Function.prototype.apply = function () {};'
        + ' _callSpread(Object.defineProperty, Object, [Array, "from", { value: patched }]); Array.from([1]);',
      true,
    ],
    [
      'delegating Function.prototype.apply still preserves direct Reflect.set.apply patch',
      'Function.prototype.apply = function (t, a) { return Reflect.apply(this, t, a); };'
        + ' Reflect.set.apply(Reflect, [Array, "from", patched]); Array.from([1]);',
      false,
    ],
    [
      'delegating Function.prototype.call still preserves direct Object.defineProperty.call patch',
      'Function.prototype.call = function (t, ...a) { return Reflect.apply(this, t, a); };'
        + ' Object.defineProperty.call(null, Array, "from", { value: patched }); Array.from([1]);',
      false,
    ],
  ]) {
    const first = await transform(source);
    const second = await transform(first);
    check(`${ emitter }: ${ label }`, first.includes('/array/from'), expectPure);
    check(`${ emitter }: ${ label } survives pass 2`, second.includes('/array/from'), expectPure);
  }
  // Execute each pass in a fresh process so writes and pure imports share the same realm.
  for (const [label, source, copies] of [
    [
      'Reflect.set uses the updated target in its argument list',
      'const args = [{}, "from", patched]; args[0] = Array; Reflect.set(...args);',
      [['{}', 71]],
    ],
    [
      'Object.assign uses the last source that supplies from',
      'const args = [Array, { from: () => "patched" }]; args.push({ extra: 1 }, unknownObj); Object.assign(...args);',
      [['{}', 'patched'], ['{ from: patched }', 71]],
    ],
  ]) {
    const first = await transform(`${ source } const result = Array.from([1]);`);
    const second = await transform(first);
    for (const [stage, output] of [['first', first], ['second', second]]) {
      const run = `${ output }\nprocess.stdout.write(JSON.stringify(result));`;
      for (const [state, native] of [['absent', 'delete Array.from;'], ['broken', 'Array.from = () => 99;']]) {
        for (const [copy, expected] of copies) {
          const setup = `${ native } globalThis.patched = function () { return this === Array ? 71 : 0; }; globalThis.unknownObj = ${ copy };`;
          const args = ['--import', `data:text/javascript,${ encodeURIComponent(setup) }`, '--input-type=module', '--eval', run];
          const { stdout } = await promisify(execFile)(process.execPath, args, { cwd: import.meta.dirname });
          check(`${ emitter }: ${ label } (${ stage }, ${ state }, ${ copy })`, JSON.parse(stdout), expected);
        }
      }
    }
  }
  // Callee side effects in sequence prefixes and `.bind(...)` receivers survive call folding.
  for (const [label, source] of [
    [
      'effectful bind receiver on direct callee',
      'function pick(a, b) { return b; } let ticks = 0; pick.bind(++ticks)(1, Array).from([1]);',
    ],
    [
      'effectful sequence before bind on direct callee',
      'function pick(a, b) { return b; } let ticks = 0; ((++ticks, pick).bind(null))(1, Array).from([1]);',
    ],
    [
      'effectful chained bind receiver on direct callee',
      'function pick(a, b) { return b; } let ticks = 0; pick.bind(++ticks).bind(null)(1, Array).from([1]);',
    ],
    [
      'pure sequence around effectful bind callee',
      'function pick(a, b) { return b; } let ticks = 0; (0, pick.bind(++ticks))(1, Array).from([1]);',
    ],
  ]) {
    const output = await transform(source);
    check(`${ emitter }: ${ label } keeps side effect`, output.includes('++ticks'), true);
    check(`${ emitter }: ${ label } still polyfills`, output.includes('/array/from'), true);
  }
  // Detached comma `.bind` throws natively and must keep its side effect and not unwrap.
  {
    const output = await transform(
      'function _callSpread(a, e, l) { return a.apply(e, l); } function pick(a, b) { return b; }'
        + ' let ticks = 0; ((++ticks, _callSpread.bind)(null))(pick, null, [1, Array]).from([1]);',
    );
    check(`${ emitter }: detached comma bind keeps side effect`, output.includes('++ticks'), true);
    check(`${ emitter }: detached comma bind does not polyfill`, output.includes('/array/from'), false);
  }
}
// Single-pass Babel (`@babel/plugin-transform-spread` + `core-js-babel-plugin`) and cloned Babel AST without `start`/`end`.
{
  const singlePass = (await transformAsync(
    'let n = 0; function pick(a, b) { return b; } pick(...[++n, Array]).from = patched; Array.from([1]);',
    {
      filename: 'input.mjs',
      configFile: false,
      babelrc: false,
      plugins: [spreadPlugin, [plugin, options]],
    },
  )).code;
  check('babel single-pass with transform-spread preserves patch', singlePass.includes('/array/from'), false);

  const clonedSource = 'function _callSpread(a, e, l) { return a.apply(e, l); } function pick(a, b) { return b; }'
    + ' _callSpread(pick, void 0, [1, Array]).from([1]);';
  const cloned = (await transformFromAstAsync(babelTypes.cloneNode(babelParse(clonedSource, { sourceType: 'module' }), true), null, {
    filename: 'input.mjs',
    configFile: false,
    babelrc: false,
    plugins: [[plugin, options]],
  })).code;
  check('babel cloned AST without start/end keeps hoisted _callSpread active', cloned.includes('/array/from') && /(?<!function\s)_callSpread\(pick\b/.test(cloned), true);
}
// A namespace wrapper and its default value are distinct: a second default hop stays opaque.
for (const [prefix, expression, expected] of [
  ['import value from "@core-js/pure/actual/reflect/apply";', 'value', true],
  ['import value from "@core-js/pure/actual/reflect/apply"; const alias = (effect(), value);', 'alias', true],
  ['import * as ns from "@core-js/pure/actual/reflect/apply";', 'ns', false],
  ['import * as ns from "@core-js/pure/actual/reflect/apply";', 'ns.default', true],
  ['import * as ns from "@core-js/pure/actual/reflect/apply"; const value = ns.default;', 'value.default', false],
  ['const value = { default: function () {} };', 'value.default', false],
  ['let first = second; let second = first;', 'first', false],
  ['var alias = value; var value = require("@core-js/pure/actual/reflect/apply"); function read() { alias; }', 'alias', false],
  ['if (true) { var alias = value; } var value = require("@core-js/pure/actual/reflect/apply"); function read() { alias; }', 'alias', false],
  ['var alias = value; var value = require("@core-js/pure/actual/reflect/apply");', 'alias', false],
  ['var alias = value; var value = _interopRequireDefault(require("@core-js/pure/actual/reflect/apply"));', 'alias.default', false],
]) runBoth(`module default source: ${ expression }`, `${ prefix } ${ expression };`, (parser, program, name) => {
  const statement = parser.pickPath(program, 'ExpressionStatement');
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  check(
    name,
    moduleDefaultSource({ node: statement.node.expression, scope: statement.scope, adapter, path: statement }),
    expected ? '@core-js/pure/actual/reflect/apply' : null,
  );
});
// A read proof still requires definite initialization; only mutation reachability opts out.
runBoth(
  'conditional var callee authority',
  'function read() { return pick(); } try { var pick = function () { return Array; }; } finally {}',
  (parser, program, name) => {
    const call = parser.pickPath(program, 'CallExpression', path => path.node.callee.name === 'pick');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const hop = { node: call.node, readNode: call.node, seen: new Set(), ctx: { scope: call.scope, adapter, path: call } };
    check(`${ name }: strict read declines`, resolveInlineCalleeFunction(hop), null);
    check(
      `${ name }: possible mutation callee`,
      resolveInlineCalleeFunction(hop, { allowUninitializedCallee: true })?.node.type,
      'FunctionExpression',
    );
  },
);
for (const source of unavailableCallees) runBoth(`unavailable callee: ${ source }`, source, (parser, program, name) => {
  const call = parser.pickPath(program, 'CallExpression', path => ['pick', 'alias'].includes(path.node.callee.name));
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const hop = { node: call.node, readNode: call.node, seen: new Set(), ctx: { scope: call.scope, adapter, path: call } };
  check(`${ name }: read declines`, resolveInlineCalleeFunction(hop), null);
  check(`${ name }: mutation declines`, resolveInlineCalleeFunction(hop, { allowUninitializedCallee: true }), null);
});
// A direct receiver asks for presence once before reading the binding. A free root
// still names its own slot, while a local shadows that spelling.
for (const [source, name, bound, slot, patched] of [
  ['Array.from = patch;', 'Array', false, 'Array.from', true],
  ['const target = Array; target.from = patch;', 'target', true, 'Array.from', true],
  ['function run(Array) { Array.from = patch; }', 'Array', true, 'Array.from', false],
  ['const target = foreign; target.from = patch;', 'target', true, 'foreign.from', false],
]) runBoth(`mutation receiver: ${ source }`, source, (parser, program, label) => {
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
  const queries = [];
  for (const method of ['hasBinding', 'getBinding']) {
    const lookup = adapter[method];
    adapter[method] = function (ask) {
      if (ask.name === name) queries.push(method);
      return lookup.call(this, ask);
    };
  }
  const site = parser.pickPath(program, 'AssignmentExpression');
  const { mutated, handleSite, finalize } = beginMutationPrePass({ rootNode: program.node, adapter, census: { hasMutationShapes: true } });
  handleSite(site);
  finalize();
  check(`${ label }/queries up to the first binding read`, queries.slice(0, 2).join(','), bound ? 'hasBinding,getBinding' : 'hasBinding');
  check(`${ label }/${ slot }`, mutated.has(slot), patched);
});

// An unbound direct callee cannot resolve to a local body or a pure invoker. Do not copy
// the alias history for that refusal; a bound callee still forks it and keeps the caller's set.
for (const method of ['usage-global', 'usage-pure']) for (const [prefix, invocation, expected, copies] of [
  ['', 'new Int32Array(1)', null, 0],
  ['', 'foreign()', null, 0],
  ['', 'foreign?.()', null, 0],
  ['function Factory() { return Array; }', 'new Factory()', 'FunctionDeclaration', 1],
  ['function Factory() { return Array; } const alias = Factory;', 'new alias()', 'FunctionDeclaration', 1],
  ['function Factory() { return Array; }', 'Factory()', 'FunctionDeclaration', 1],
  ['const Factory = () => Array;', 'Factory?.()', 'ArrowFunctionExpression', 1],
  ['let Factory; Factory = function () { return Array; };', 'new Factory()', 'FunctionExpression', 1],
  [
    'import invoke from "@core-js/pure/actual/reflect/apply"; function Factory() { return Array; }',
    'invoke(Factory, null, [])',
    'FunctionDeclaration',
    1,
  ],
]) runBoth(`${ method }/callee opening: ${ prefix } ${ invocation }`, `${ prefix } ${ invocation };`, (parser, program, label) => {
  const path = parser.pickPath(program, 'ExpressionStatement', item => item.node.expression.type !== 'AssignmentExpression');
  const node = unwrapRuntimeExpr(path.node.expression);
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method });
  const seen = new Set(['unrelated']);
  const iterate = seen[Symbol.iterator];
  let copied = 0;
  seen[Symbol.iterator] = function * () {
    copied++;
    yield * iterate.call(this);
  };
  const result = resolveInlineCalleeFunction({ node, seen, ctx: { scope: path.scope, adapter, path } });
  check(`${ label }/body`, result?.node.type ?? null, expected);
  check(`${ label }/history copies`, copied, copies);
  check(`${ label }/caller history stays intact`, seen.size, 1);
});

finish();
