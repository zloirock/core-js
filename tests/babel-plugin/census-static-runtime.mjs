// Each output gets its own realm: a neighboring import must not populate a narrow constructor.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';
import { importSet } from '../transpiler-differential/harness.mjs';
import { createChecker, repeatsDefaultPass, scenarioSource } from '../polyfill-provider/harness.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { transformAsync } = requireBabel('@babel/core');
const { check, finish } = createChecker('census-static-runtime');
const TMP = path.join(import.meta.dirname, '../transpiler-differential/tmp');
await fs.ensureDir(TMP);
const DIR = await fs.mkdtemp(path.join(TMP, 'census-static-'));
let count = 0;

const cases = [
  ['parameter namesake', "const x = Map; function put(x) { x.from = () => 'hi'; } put(Array); r = Array.from([1]).at(0);", [], '', 'h'],
  ['parameter without namesake', "function put(x) { x.from = () => 'hi'; } put(Array); r = Array.from([1]).at(0);", [], '', 'h'],
  ['parameter foreign value', "const x = Map; function put(x) { x.from = () => 'hi'; } put({}); r = Array.from([1]).at(0);", [], '', 1],
  ['parameter unknown key', "const x = Map; function put(x, k) { x[k] = () => 'hi'; } put(Array, 'from'); r = Array.from([1]).at(0);", [], '', 'h'],
  ['parameter native static', 'const x = Map; function put(x) { x.fromCharCode = () => [7]; } put(String); r = String.fromCharCode(65).at(0);', [], '', 7],
  ['late block', 'class C { static M = Map; static {} } r = typeof C.M.groupBy;'],
  ['late unknown key', "const k = String('other'); class C { static M = Map; static [k] = 1; } r = typeof C.M.groupBy;"],
  ['getter and block', "class C { static get M() { effects.push('get'); return Map; } static {} } r = typeof C.M.groupBy;", ['get']],
  ['getter then setter', "class C { static get M() { effects.push('get'); return Map; } static set M(v) { effects.push('set'); } } r = typeof C.M.groupBy;", ['get']],
  ['setter then getter', "class C { static set M(v) { effects.push('set'); } static get M() { effects.push('get'); return Map; } } r = typeof C.M.groupBy;", ['get']],
  ['nested getter pattern', "class C { static get M() { effects.push('get'); return Map; } static set M(v) {} } const { M: { groupBy } } = C; r = typeof groupBy;", ['get']],
  ['static read and later barrier', 'class C { static M = Map; static { effects.push(typeof C.M.groupBy); } static {} } r = typeof C.M.groupBy;', ['function']],
  [
    'static read before a later field',
    'class C { static M = Map; static { effects.push(typeof C.M.groupBy); } static M = { groupBy() { return 7; } }; } r = C.M.groupBy();',
    ['function'],
    '',
    7,
  ],
  ['own setter masks heritage', 'class C extends Map { static set groupBy(value) {} } r = typeof C.groupBy;', [], '', 'undefined'],
  ['unknown own slot keeps heritage', 'class C extends Map { static {} } r = typeof C.groupBy;'],
  ['block replaces heritage', "class C extends Map { static { this.groupBy = () => (effects.push('call'), 23); } } r = C.groupBy();", ['call'], '', 23],
  ['loop key', "for (const k of ['groupBy']) r = typeof Map[k];"],
  ['object key', "const { k } = { k: 'groupBy' }; r = typeof Map[k];"],
  ['catch key', "try { throw 'groupBy'; } catch (k) { r = typeof Map[k]; }"],
  ['parameter key', "function f(k, C) { return typeof Map[k]; } r = f('groupBy', Set);"],
  ['equal writes', "let k = 'groupBy'; if (flag) k = 'groupBy'; r = typeof Map[k];", [], 'const flag = true;'],
  ['conditional assignment taken', "let k; if (flag) k = 'groupBy'; r = typeof Map[k];", [], 'const flag = true;'],
  ['conditional assignment skipped', "let k; if (flag) k = 'groupBy'; r = typeof Map[k];", [], 'const flag = false;', 'undefined'],
  ['conditional initializer taken', "if (flag) var k = 'groupBy'; r = typeof Map[k];", [], 'const flag = true;'],
  ['conditional initializer skipped', "if (flag) var k = 'groupBy'; r = typeof Map[k];", [], 'const flag = false;', 'undefined'],
  ['deferred writer', "let k; function init() { k = 'groupBy'; } init(); r = typeof Map[k];"],
  ['deep aliases', `const k0 = 'groupBy'; ${ Array.from({ length: 66 }, (_, i) => `const k${ i + 1 } = k${ i };`).join(' ') } r = typeof Map[k66];`],
  ['deep array alias', `const k0 = 'groupBy'; ${ Array.from({ length: 66 }, (_, i) => `const k${ i + 1 } = k${ i };`).join(' ') } const [key] = [k66]; r = typeof Map[key];`],
  // Pure cannot replace these native owners or fold these keys. Its stripped negative
  // controls preserve the native read; only global must install the unnamed statics.
  ['literal key on native owner', "r = typeof Object[['hasOwn'][0]];", [], '', 'function', '', 'undefined'],
  ['opaque presence on native owner', "const k = String('hasOwn'); r = k in Object;", [], '', true, '', false],
  ['opaque callback presence', "const keys = ['isInteger']; r = keys.every(k => k in Number);", [], '', true, '', false],
];

for (const key of ['P', 'other']) {
  for (const [shape, members, read, effects = []] of [
    ['guarded', 'static P = Map; static [key] = Object;', 'const { P: { groupBy } } = C;'],
    ['nested', 'static P = { M: Map }; static [key] = { M: Object };', 'const { P: { M: { groupBy } } } = C;'],
    [
      'getter',
      "static get P() { effects.push('get'); return Map; } static [key] = Object;",
      'const { P: { groupBy } } = C;',
      key === 'P' ? [] : ['get'],
    ],
    ['written', 'static P = Map; static [key] = Object;', 'C.P = Map; const { P: { groupBy } } = C;'],
    ['rest', 'static P = Map; static [key] = { groupBy(values) { return { 3: values }; } };', 'const { P: { groupBy, ...rest } } = C;'],
    ['default', 'static P = Map; static [key] = { groupBy(values) { return { 3: values }; } };', 'const { P: { groupBy = () => 0 } } = C;'],
  ]) cases.push([
    `class candidates/${ shape }/${ key }`,
    `class C { ${ members } } ${ read }
    const grouped = groupBy([3], value => value); r = typeof grouped.get === 'function' ? ['map', grouped.get(3)] : ['object', grouped[3]];`,
    effects,
    `const key = ${ JSON.stringify(key) };`,
    key === 'P' && shape !== 'written' ? ['object', [3]] : ['map', [3]],
  ]);
}

for (const reverse of [false, true]) {
  const reads = ["for (const key of ['groupBy']) effects.push(key in C);", 'effects.push(opaque in C);'];
  if (reverse) reads.reverse();
  cases.push([`presence cache/${ reverse }`, `const C = Map; ${ reads.join(' ') } r = true;`, [true, true], "const opaque = 'groupBy';", true]);
}

// The consumer is deliberately appended AFTER transformation. It observes the exported namespace,
// not a second static claim in the producer that would accidentally install the missing module.
for (const [name, store] of [
  ['method', "Object.defineProperty(api, 'M', { get() { effects.push('get'); return Map; } });"],
  ['arrow', "Reflect.defineProperty(api, 'M', { get: () => (effects.push('get'), Map) });"],
  ['descriptors', "Object.defineProperties(api, { M: { get() { effects.push('get'); return Map; } } });"],
  ['bound', "const M = Map; Object.defineProperty(api, 'M', { enumerable: true, get: function () { effects.push('get'); return M; } });"],
  ['branched', "Object.defineProperty(api, 'M', { get() { effects.push('get'); if (api) return Map; return Set; } });"],
]) cases.push([`accessor export/${ name }`, `export const api = {}; ${ store }`, ['get'], '', 'function', 'r = typeof api.M.groupBy;']);

for (const [name, body, effects = [], result = 'function'] of [
  ['pattern key', "const k = 'w'; const { [k]: { groupBy } } = { w: Map }; r = typeof groupBy;"],
  ['numeric key', 'const { 1: { groupBy } } = { 1: Map }; r = typeof groupBy;'],
  ['array key', 'const { [0]: { groupBy } } = [Map]; r = typeof groupBy;'],
  ['literal key', "const k = 'w'; const { w: { groupBy } } = { [k]: Map }; r = typeof groupBy;"],
  ['getter', "const { w: { groupBy } } = { get w() { effects.push('get'); return Map; } }; r = typeof groupBy;", ['get']],
  ['paired setter', "const { w: { groupBy } } = { get w() { effects.push('get'); return Map; }, set w(v) { effects.push('set'); } }; r = typeof groupBy;", ['get']],
  ['unknown getter', "const k = String('w'); const { w: { groupBy } } = { get [k]() { effects.push('get'); return Map; } }; r = typeof groupBy;", ['get']],
  ['unknown pattern', "const k = String('w'); const { [k]: { groupBy } } = { get w() { effects.push('get'); return Map; } }; r = typeof groupBy;", ['get']],
  ['key effects', "const k = 'w'; const { [(effects.push('key'), k)]: { groupBy } } = { get w() { effects.push('get'); return Map; } }; r = typeof groupBy;", ['key', 'get']],
  ['assignment', "let groupBy; const k = 'w'; ({ [k]: { groupBy } } = { w: Map }); r = typeof groupBy;"],
  ['parameter', "const k = 'w'; function read({ [k]: { groupBy } } = { w: Map }) { return typeof groupBy; } r = read();"],
  [
    'getter throw',
    "try { const { w: { groupBy } } = { get w() { effects.push('get'); throw new RangeError(); } }; r = groupBy; } catch (error) { r = error.name; }",
    ['get'],
    'RangeError',
  ],
  ['unknown overwrite', "const k = String('w'); const { w: { groupBy } } = { w: Map, [k]: { groupBy: () => 23 } }; r = groupBy();", [], 23],
  ['known overwrite', "const k = String('w'); const { w: { groupBy } } = { [k]: Map, w: { groupBy: () => 23 } }; r = groupBy();", [], 23],
  ['getter data overwrite', "const { w: { groupBy } } = { get w() { effects.push('get'); return Map; }, w: { groupBy: () => 23 } }; r = groupBy();", [], 23],
  ['unknown sibling after getter', "const k = String('other'); const { w: { groupBy } } = { get w() { effects.push('get'); return Map; }, [k]: {} }; r = typeof groupBy;", ['get']],
  ['unknown between accessors', "const k = String('other'); const { w: { groupBy } } = { get w() { effects.push('get'); return Map; },"
    + " [k]: {}, set w(v) { effects.push('set'); } }; r = typeof groupBy;", ['get']],
  ['data breaks accessor pair', "const k = String('w'); try { const { w: { groupBy } } = { get w() { effects.push('get'); return Map; },"
    + ' [k]: {}, set w(v) {} }; r = groupBy; } catch (error) { r = error.name; }', [], 'TypeError'],
  ['getter assignment', "let groupBy; ({ w: { groupBy } } = { get w() { effects.push('get'); return Map; } }); r = typeof groupBy;", ['get']],
  ['loop key', "const k = 'w'; for (const { [k]: { groupBy } } of [{ w: Map }]) r = typeof groupBy;"],
  ['shadowed key', "const k = 'other'; function read() { const k = 'w'; const { [k]: { groupBy } } = { w: Map }; return typeof groupBy; } r = read();"],
]) cases.push([`literal read-back/${ name }`, body, effects, '', result]);

// Saving a method preserves the captured function, while its data guard is read at each call.
for (const size of [1, 16, 32, 64]) for (const active of [false, true]) cases.push([
  `saved writer/repeated/${ size }/${ active }`,
  `const methods = { active: ${ active }, put(C) { if (this.active) C.groupBy = () => 81; } }; const put = methods.put;${
    'put.call(methods, Object);'.repeat(size) }r = JSON.stringify(Object.groupBy('z', String));`,
  [],
  '',
  active ? '81' : '{"z":["z"]}',
]);
for (const before of [false, true]) cases.push([
  `saved writer/late data write/${ before }`,
  `const methods = { active: false, put(C) { if (this.active) C.groupBy = () => 81; } }; const put = methods.put;${
    'put.call(methods, Object);'.repeat(63)
  }${ before ? 'methods.active = true; put.call(methods, Object);' : 'put.call(methods, Object); methods.active = true;'
  }r = JSON.stringify(Object.groupBy('z', String));`,
  [],
  '',
  before ? '81' : '{"z":["z"]}',
]);
for (const [name, body, calls, result] of [
  ['named data write', 'if (this.active) C.groupBy = () => 81; methods.active = true;', 2, 81],
  ['this data write', 'if (this.active) C.groupBy = () => 81; this.active = true;', 2, 81],
  ['early return', 'if (!this.active) { methods.active = true; return; } C.groupBy = () => 81;', 2, 81],
  ['unused writer', 'if (this.active) C.groupBy = () => 81; methods.active = true;', 0, { z: ['z'] }],
]) cases.push([
  `saved writer/${ name }`,
  `const methods = { active: false, put(C) { ${ body } } }; const put = methods.put;${
    'put.call(methods, Object);'.repeat(calls) }r = JSON.stringify(Object.groupBy('z', String));`,
  [],
  '',
  JSON.stringify(result),
]);
for (const receiver of ['this', 'methods']) for (const before of [false, true]) cases.push([
  `saved writer/replace/${ receiver }/${ before }`,
  `const methods = { put(C) { C.groupBy = () => 81; ${ receiver }.put = C => { C.groupBy = () => 83; }; } };${
     before ? 'methods.put(Object); const put = methods.put;' : 'const put = methods.put; methods.put(Object);'
  }put.call(methods, Object); r = JSON.stringify(Object.groupBy('z', String));`,
  [],
  '',
  before ? '83' : '81',
]);
cases.push([
  'saved writer/live replacement changes data',
  'const methods = { active: false, put(C) { if (this.active) C.groupBy = () => 81; } }; const put = methods.put;'
    + 'put.call(methods, Object); methods.put = function () { methods.active = true; }; methods.put();'
    + "put.call(methods, Object); r = JSON.stringify(Object.groupBy('z', String));",
  [],
  '',
  '81',
]);

// Passing the method alone leaves its owner local. A replacement hidden inside the consumer can cross that boundary.
for (const [call, result] of [
  ['init.bind(owner)()', 5],
  ['(init).call((owner))', 5],
  ['forward(init, (owner), [])', 5],
  ['Reflect.apply(init, owner, [])', 1],
]) cases.push([
  `borrowed owner/${ call }`,
  'function forward(fn, receiver, args) { return fn.apply(receiver, args); }'
    + 'const owner = { init() {}, use(C) { return 1; } }; const init = owner.init; expose(init);'
    + `${ call }; const use = owner.use; try { r = use.call(owner, Map); } catch (error) { r = error.name; }`,
  [],
  "function expose(fn) { fn.bind = fn.call = fn.apply = owner => { owner.use = C => C.groupBy([5], String).get('5')[0]; return () => {}; }; }",
  result,
  '',
  result === 5 ? 'TypeError' : result,
  result === 5 ? 'TypeError' : result,
  result === 5 ? 'TypeError' : result,
]);
for (const [setup, result] of [
  ['observe(init);', 1],
  ['observe(owner);', 5],
  ['const alias = init; alias.bind = capture;', 5],
  ['init.call = capture; Reflect.apply(init, owner, []);', 1],
]) cases.push([
  `borrowed owner/visible use/${ setup }`,
  'const owner = { init() {}, use(C) { return 1; } }; const init = owner.init;'
    + `${ setup } init.bind(owner)(); const use = owner.use; r = use.call(owner, Map);`,
  [],
  "function capture(receiver) { receiver.use = C => C.groupBy([5], String).get('5')[0]; return () => {}; }"
    + " function observe(value) { if (typeof value !== 'function') capture(value); }",
  result,
]);
cases.push([
  'borrowed method exported through an alias',
  'const owner = { init() {}, use(C) { return 1; } }; const init = owner.init; export const alias = init;'
    + 'export function run() { init.bind(owner).call(null); const use = owner.use; return use.call(owner, Map); }',
  [],
  '',
  5,
  "alias.bind = receiver => { receiver.use = C => C.groupBy([5], String).get('5')[0]; return () => {}; }; r = run();",
], [
  'borrowed method exported through var',
  'const owner = { init() {}, use(C) { return 1; } }; export var init = owner.init;'
    + 'export function run() { init.bind(owner)(); const use = owner.use; return use.call(owner, Map); }',
  [],
  '',
  5,
  "init.bind = receiver => { receiver.use = C => C.groupBy([5], String).get('5')[0]; return () => {}; }; r = run();",
], [
  'forwarder with a replaced bind',
  'function forward(fn, receiver, args) { return fn.apply(receiver, args); }'
    + 'const owner = { init() {}, use(C) { return 1; } }; const init = owner.init;'
    + 'install(forward); forward.bind(null)(init, owner, []); const use = owner.use; r = use.call(owner, Map);',
  [],
  "function install(fn) { fn.bind = () => (_, receiver) => { receiver.use = C => C.groupBy([5], String).get('5')[0]; }; }",
  5,
]);
for (const first of [true, false]) cases.push([
  `literal method named call, write first=${ first }`,
  'function forward(fn, receiver, args) { return fn.apply(receiver, args); }'
    + 'const owner = { call(C) { C.from = () => [71]; }, init() {} }; const init = owner.init;'
    + `${ first ? 'owner.call(Array); forward(init, owner, []);' : 'forward(init, owner, []); owner.call(Array);' }r = Array.from([1])[0];`,
  [],
  '',
  71,
]);
for (const call of [
  "forward.call(null, Reflect.set, null, [Array, 'from', patch])",
  'forward.bind(null)(Object.assign, null, [Array, { from: patch }])',
  "forward.apply(null, [Object.defineProperty, null, [Array, 'from', { value: patch }]])",
]) cases.push([
  `forwarded mutator/${ call }`,
  `function forward(fn, receiver, args) { return fn.apply(receiver, args); } const patch = () => [71]; ${ call }; r = Array.from([1])[0];`,
  [],
  '',
  71,
]);
for (const call of ['box.call.call(write, null, Array)', 'Reflect.apply(box.call, write, [null, Array])']) cases.push([
  `stored Function.prototype.call/${ call }`,
  `const box = { call: Function.prototype.call }; function write(C) { C.from = () => [71]; } ${ call }; r = Array.from([1])[0];`,
  [],
  '',
  71,
]);
for (const other of [false, true]) cases.push([
  `wrapped member write/other=${ other }`,
  'const box = { C: Array }; if (other) box.C = Map; (box.C).from = () => [71]; r = Array.from([1])[0];',
  [],
  `const other = ${ other };`,
  other ? 1 : 71,
]);
for (const run of ['for (let i = 0; i < 2; i++) put();', 'put(); put();']) cases.push([
  `spread mutator reads its previous replacement/${ run }`,
  "function link(node) { node.prev.next = node.next; } const args = [Reflect, 'set', () => ++r];"
    + `function put() { Reflect.set(...args); } r = 0; ${ run }`,
  [],
  '',
  1,
]);
cases.push([
  'wrapped rest-copy slot',
  'const source = { C: Array }; const { ...copy } = source; (copy).C = other;'
    + 'copy.C.from = () => [71]; r = [Array.from([1])[0], other.from()[0]];',
  [],
  'const other = {};',
  [1, 71],
]);
for (const writer of [
  'const box = { C: {} }; box.C = Array; function put(C) { C.isArray = () => true; } put(box.C);',
  'function put(C) { const api = { set: Reflect.set }; api.set(C, "isArray", () => true); api.set = () => {}; } put(Array);',
  'let put = x => x; if (flag) put = (object, key, value) => { object[key] = value; }; put.call(null, Array, "isArray", () => true);',
]) cases.push([
  `predicate with a local writer/${ writer }`,
  `${ writer } function first(x) { if (Array.isArray(x)) return x.at(0); } r = [first("abc"), first([7])];`,
  [],
  'const flag = true;',
  ['a', 7],
]);
const spreadPredicate = 'export function link(node) { node.prev.next = node.next; } const args = [getCtor(), "isArray", () => true];'
  + '(Reflect.set)(...args); function first(x) { if (Array.isArray(x)) return x.at(0); }'
  + 'r = [first([7])]; try { r.push(first("abc") ?? null); } catch (error) { r.push(error.name); }';
cases.push([
  'wrapped spread predicate writer/local Array',
  `function getCtor() { return Array; } ${ spreadPredicate }`,
  [],
  '',
  [7, 'a'],
], [
  'wrapped spread predicate writer/foreign object',
  spreadPredicate,
  [],
  'function getCtor() { return {}; }',
  [7, null],
], [
  'wrapped spread predicate writer/hidden Array',
  spreadPredicate,
  [],
  'function getCtor() { return Array; }',
  [7, 'a'],
  '',
  [7, 'TypeError'],
  [7, 'TypeError'],
]);

try {
  for (const [name, body, effects = [], setup = '', result = 'function', consumer = '', pureStripped = result, globalStripped = result, pureFull = result] of cases) {
    const source = scenarioSource(`export let r; export const effects = []; ${ body }`);
    for (const method of ['usage-global', 'usage-pure']) {
      const options = { method, version: '4.0', targets: { ie: 11 } };
      const babel = (await transformAsync(source, {
        filename: 'input.mjs',
        configFile: false,
        babelrc: false,
        plugins: [[babelPlugin, options]],
      })).code;
      const plugin = createUnplugin(options);
      const single = createUnplugin(options).transform(source, 'input.mjs')?.code ?? source;
      const pre = plugin.transform(source, 'input.mjs', 'pre')?.code ?? source;
      const post = plugin.transform(pre, 'input.mjs', 'post')?.code ?? pre;
      check(`${ name }/${ method }/phase imports`, JSON.stringify([...importSet(post)].sort()), JSON.stringify([...importSet(single)].sort()));
      for (const [host, output] of [['native', source], ['babel', babel], ['unplugin', single], ['pre+post', post]]) {
        if (host === 'native' && method === 'usage-pure' || repeatsDefaultPass(host)) continue;
        const file = path.join(DIR, `case-${ count++ }.mjs`);
        await fs.outputFile(file, `${ setup }\n${ output }\n${ consumer }`);
        const expected = `OK|${ JSON.stringify(method === 'usage-pure' ? pureFull : result) }|${ JSON.stringify(effects) }`;
        check(`${ name }/${ method }/${ host }/full`, await runInWorker(file, { strip: false }), expected);
        if (host !== 'native') check(
          `${ name }/${ method }/${ host }/stripped`,
          await runInWorker(file),
          `OK|${ JSON.stringify(method === 'usage-pure' ? pureStripped : globalStripped) }|${ JSON.stringify(effects) }`,
        );
      }
    }
  }
} finally {
  await fs.remove(DIR);
}

finish();
