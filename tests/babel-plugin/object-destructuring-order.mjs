// Execute the same source and both generated programs in fresh realms. The observer is
// outside the transform so getters and earlier writes remain visible even to closed-call analysis.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import babelPlugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { createChecker, repeatsDefaultPass, scenarioSource } from '../polyfill-provider/harness.mjs';
import { runInWorker } from '../transpiler-differential/realm-runner.mjs';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href) : createRequire(import.meta.url);
const { transformAsync } = requireBabel('@babel/core');
const { check, finish } = createChecker('object-destructuring-order');
async function outputs(source, method, script = false, typescript = false) {
  const options = { method, version: '4.0', targets: { ie: 11 } };
  const filename = typescript ? 'input.ts' : script ? 'input.cjs' : 'input.mjs';
  const babel = await transformAsync(source, {
    configFile: false,
    babelrc: false,
    filename,
    sourceType: script ? 'script' : 'module',
    parserOpts: { plugins: typescript ? ['typescript'] : [] },
    plugins: [[babelPlugin, options]],
  });
  const plugin = createUnplugin(options);
  const first = plugin.transform(source, filename)?.code ?? source;
  return [['native', source], ['babel', babel.code], ['unplugin', first], ['second-pass', plugin.transform(first, filename, 'post')?.code ?? first]];
}

for (const method of ['usage-pure', 'usage-global']) for (const [statement, value] of [
  ['(({ x } = { x: 5 }), 7);', 7],
  ['if (true) (({ x } = { x: 5 }), "done");', 'done'],
  ['(({ x } = { x: 5 }), (({ x } = { x: 9 }), 0));', 0],
  ['(({ x } = { x: 5 }), "use strict"); function sloppy() { return this !== undefined; } sloppy();', true],
]) {
  for (const [host, code] of await outputs(`var x; ${ statement }`, method, true)) {
    check(`completion/${ method }/${ host }/${ statement }`, runInNewContext(code), value);
  }
}

const evalParameter = `function read({
  from: first,
  // core-js-disable-next-line -- keep the second read native
  from: second,
} = Array) {
  eval('var first = 99');
  return first;
}`;
for (const [host, code] of await outputs(evalParameter, 'usage-pure', true)) {
  if (repeatsDefaultPass(host)) continue;
  check(`sloppy parameter redeclaration/${ host }`, runInNewContext(`${ code }\nread();`, { require: requireBabel }), 99);
}

for (const conditional of [false, true]) {
  const write = 'Leaf.C = { groupBy(xs) { return xs; } };';
  const source = 'class Base { static C = Map; } class Leaf extends Base {} '
    + `${ conditional ? 'if (flag) ' : '' }${ write } Leaf.C.groupBy([3], String);`;
  for (const [host, code] of await outputs(source, 'usage-global')) {
    if (host !== 'native') check(`inherited field import/${ conditional }/${ host }`, code.includes('es.map.group-by'), conditional);
  }
}

const cases = [
  [
    'bodyless computed global',
    'const order = []; if (true) var { [(order.push(typeof P), "Promise")]: P } = globalThis; return [order, typeof P];',
    'read()',
    [['undefined'], 'function'],
  ],
  [
    'computed global',
    'const order = []; var { [(order.push(typeof P), "Promise")]: P } = globalThis; return [order, typeof P];',
    'read()',
    [['undefined'], 'function'],
  ],
  [
    'const in computed key',
    'try { const { [(note(typeof P), "Promise")]: P } = globalThis; return P; } catch (e) { return e.name; }',
    'read()',
    'ReferenceError',
    'globalThis.note = () => {};',
  ],
  [
    'member address',
    'const sink = {}; try { ({ at: sink[key()] } = box.rows); return sink.m.call([5], 0); } catch (e) { return e.name; }',
    'read()',
    5,
    'globalThis.box = { get rows() { effects.push("rows"); return [3]; } }; globalThis.key = () => (effects.push("key"), "m");',
    ['rows', 'key'],
    'delete Array.prototype.at;',
  ],
  [
    'abrupt source',
    'try { ({ at: target[key()] } = box.rows); } catch (e) { return e.name; }',
    'read()',
    'RangeError',
    'globalThis.box = { get rows() { effects.push("rows"); throw RangeError(); } }; globalThis.key = () => effects.push("key");',
    ['rows'],
  ],
  [
    'nested target',
    '({ row: { at: holder.slot.method } } = box); return saved.method.call([7], 0);',
    'read()',
    7,
    'globalThis.saved = {}; globalThis.holder = { get slot() { effects.push("target"); return saved; } }; '
    + 'globalThis.box = { get row() { effects.push("row"); return [3]; } };',
    ['row', 'target'],
    'delete Array.prototype.at;',
  ],
  [
    'computed nested destination',
    'const box = {}; try { ({ row: { at: box[key()] } } = source.value); '
    + 'return box.fn.call([3], 0); } catch (e) { return e.name; }',
    'read()',
    3,
    'globalThis.source = { get value() { effects.push("source"); return { row: [9] }; } }; '
      + 'globalThis.key = () => (effects.push("key"), "fn");',
    ['source', 'key'],
    'delete Array.prototype.at;',
  ],
  [
    'stored value',
    'let at; ({ items: { at } } = holder.slot = { items: [] }); return at.call([2], 0);',
    'read()',
    17,
    'globalThis.holder = { set slot(v) { effects.push("set"); v.items.at = () => 17; } };',
    ['set'],
    'delete Array.prototype.at;',
  ],
  [
    'static between getters',
    'let from, of, label; watch(() => [typeof from, typeof of]); ({ from, label, of } = Array); return label;',
    'read()',
    ['function', 'undefined'],
    'globalThis.watch = get => Object.defineProperty(Array, "label", { get });',
    [],
    'delete Array.from; delete Array.of;',
  ],
  [
    'nested static anchor',
    'let g, value; watch(() => typeof g); function mk() { return { k: globalThis }; } '
    + '({ k: { Map: { groupBy: g, 0: value } } = globalThis } = mk()); return [value, typeof g];',
    'read()',
    ['function', 'function'],
    'globalThis.watch = get => Object.defineProperty(Map, 0, { get });',
    [],
    'delete Map.groupBy;',
  ],
  ['written constructor sibling', 'let group, value; function mk() { return { k: globalThis }; } const box = mk(); '
    + 'Object.defineProperty(Map, "orderProbe", { configurable: true, get() { effects.push(typeof group); '
    + 'if (flag) throw RangeError(); return 17; } }); '
    + 'try { return [(({ k: { Map: { groupBy: group, orderProbe: value } } } = box) === box), value]; } '
    + 'catch (e) { return e.name; }', '[read(false), read(true)]', [[true, 17], 'RangeError'], '', ['function', 'function'], 'delete Map.groupBy;'],
  [
    'written and native constructor siblings',
    'let group, first, second; function mk() { return { k: globalThis }; } '
    + 'watch(() => typeof group); Object.defineProperty(Map, "ownedOrder", { get() { return 19; } }); '
    + '({ k: { Map: { groupBy: group, ownedOrder: first, outsideOrder: second } } } = mk()); return [first, second];',
    'read()',
    [19, 'function'],
    'globalThis.watch = get => Object.defineProperty(Map, "outsideOrder", { get });',
    [],
    'delete Map.groupBy;',
  ],
  [
    'rest after key',
    'function key() { effects.push(typeof fromEntries); } watch(() => effects.push(typeof fromEntries)); '
    + 'var { [(key(), "Object")]: { fromEntries }, ...other } = globalThis; return [typeof fromEntries, "Object" in other];',
    'read()',
    ['function', false],
    'globalThis.watch = get => Object.defineProperty(globalThis, "watched", { enumerable: true, get });',
    ['undefined', 'function'],
    'delete Object.fromEntries;',
  ],
  ['rest after abrupt nested read', 'let rest, value; try { ({ Object: { missing: { value }, fromEntries: sink.method, ...rest } } = globalThis); } '
    + 'catch (e) { return e.name; }', 'read()', 'TypeError', 'globalThis.sink = { set method(v) { effects.push(typeof v); } };', [], 'delete Object.fromEntries;'],
  [
    'later argument',
    'return (({ entries }) => entries)(flag ? Object : user, after());',
    'exercise(read)',
    [1, 'function'],
    'globalThis.exercise = use => { let n = 0; const user = { get entries() { return n; } }; return [use(false, user, () => ++n), typeof use(true, user, () => ++n)]; };',
    [],
    'delete Object.entries;',
  ],
  [
    'earlier parameter',
    'return ((x = after(), { entries }) => entries)(undefined, flag ? Object : user);',
    'exercise(read)',
    [1, 'function'],
    'globalThis.exercise = use => { let n = 0; const user = { get entries() { return n; } }; return [use(false, user, () => ++n), typeof use(true, user, () => ++n)]; };',
    [],
    'delete Object.entries;',
  ],
  [
    'stored selection',
    'let assigned; const local = { Array: { from: () => [8] } }; '
    + 'const { Array: { from } } = flag ? (assigned = user || globalThis) : local; return [from([3]), assigned === user];',
    '[read(true, null), read(true, { Array: { from: () => [7] } }), read(false, null)]',
    [[[3], false], [[7], true], [[8], false]],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'member beside selected default',
    'const sink = {}; let method; const shim = globalThis.orderShim; '
    + '({ held: { Array: { from: method }, Object: { keys: sink.keys } } = (effects.push("default"), shim || globalThis) } = {}); '
    + 'return [method([2])[0], sink.keys({ r: 1 })];',
    'exercise(read)',
    [[9, ['custom']], [2, ['r']]],
    'globalThis.exercise = use => { globalThis.orderShim = { Array: { from: () => [9] }, Object: { keys: () => ["custom"] } }; '
      + 'const custom = use(); globalThis.orderShim = null; return [custom, use()]; };',
    ['default', 'default'],
    'delete Array.from;',
  ],
  [
    'native nested read',
    'const { from, deep: { x }, later } = globalThis.Array || {}; return [from([1]), x, later];',
    'read()',
    [[1], 4, 8],
    'Object.defineProperty(Array, "deep", { get() { effects.push("deep"); return { get x() { effects.push("x"); return 4; } }; } }); '
    + 'Object.defineProperty(Array, "later", { get() { effects.push("later"); return 8; } });',
    ['deep', 'x', 'later'],
    'delete Array.from;',
  ],
  [
    'inherited class field',
    'class Base { static Collection = Map; } class Derived extends Base {} return Derived.Collection.groupBy([7], String).get("7");',
    'read()',
    [7],
    '',
    [],
    'delete Map.groupBy;',
    'usage-global',
  ],
  [
    'conditional inherited class field',
    'class Base { static C = Map; } class Leaf extends Base {} '
    + 'if (flag) Leaf.C = { groupBy() { effects.push(this === Leaf.C); return new Map([["k", [19]]]); } }; '
    + 'return Leaf.C.groupBy([4], () => "k").get("k")[0];',
    '[read(false), read(true)]',
    [4, 19],
    '',
    [true],
    'delete Map.groupBy;',
    'usage-global',
  ],
  [
    'inherited setter keeps its getter',
    'class Base { static get C() { return Map; } static set C(value) { effects.push(value); } } '
    + 'class Leaf extends Base {} Leaf.C = 3; return Leaf.C.groupBy([4], String).get("4");',
    'read()',
    [4],
    '',
    [3],
    'delete Map.groupBy;',
    'usage-global',
  ],
  [
    'getter receiver',
    'const owner = { collection: Map, get selected() { return this.collection; } }; return owner.selected.groupBy([8], String).get("8");',
    'read()',
    [8],
    '',
    [],
    'delete Map.groupBy;',
    'usage-global',
  ],
  [
    'assignment through retained getter',
    'let value; const data = { get held() { effects.push("held"); return flag ? Object : Map; } }; '
    + '({ held: value } = data); const result = value.groupBy([5], () => "k"); return flag ? result.k : result.get("k");',
    '[read(false), read(true)]',
    [[5], [5]],
    '',
    ['held', 'held'],
    'delete Object.groupBy; delete Map.groupBy;',
    'usage-global',
  ],
  [
    'getter-local owner in an assignment',
    'let value; const data = { get held() { const Map = { groupBy() { return 9; } }; '
    + 'effects.push("held"); return flag ? Object : Map; } }; ({ held: value } = data); '
    + 'const result = value.groupBy([3], String); return flag ? result[3][0] : result;',
    '[read(false), read(true)]',
    [9, 3],
    '',
    ['held', 'held'],
    'delete Object.groupBy; delete Map.groupBy;',
    'usage-global',
  ],
  [
    'inherited default',
    'const base = { group: Object }; const { group: { groupBy } = Map } = { __proto__: base }; return groupBy([9], String)[9];',
    'read()',
    [9],
    '',
    [],
    'delete Map.groupBy; delete Object.groupBy;',
    'usage-global',
  ],
  [
    'loop head RHS in TDZ',
    'const rows = [[1]]; try { for (const { at: rows } of rows) return typeof rows; } catch (e) { return e.name; }',
    'read()',
    'ReferenceError',
  ],
  [
    'loop head RHS closure retains TDZ',
    'const rows = [3]; let get; for (const { at: rows } of (get = () => rows, [[1]])) { '
    + 'try { return [typeof rows, get()]; } catch (e) { return [typeof rows, e.name]; } }',
    'read()',
    ['function', 'ReferenceError'],
    '',
    [],
    'delete Array.prototype.at;',
  ],
  [
    'loop body shadows head binding',
    'for (const { at, x = 8 } of [[1]]) { const x = 99; return [at.call([5], 0), x]; }',
    'read()',
    [5, 99],
    '',
    [],
    'delete Array.prototype.at;',
  ],
  [
    'var head binding remains observable after the body',
    'for (var { at } of [[1]]) { const at = 2; effects.push(at); } return at.call([9], 0);',
    'read()',
    9,
    '',
    [2],
    'delete Array.prototype.at;',
  ],
  [
    'catch body shadows outer default',
    'const x = 8; try { throw [1]; } catch ({ at, value = x }) { const x = 99; return [at.call([5], 0), value, x]; }',
    'read()',
    [5, 8, 99],
    '',
    [],
    'delete Array.prototype.at;',
  ],
  [
    'catch direct eval in default',
    'const x = 8; try { throw []; } catch ({ at, value = eval("x") }) { const x = 99; return [typeof at, value, x]; }',
    'read()',
    ['function', 8, 99],
    '',
    [],
    'delete Array.prototype.at;',
  ],
  [
    'catch sibling default observes method',
    'try { throw [1]; } catch ({ at, missing = (effects.push(typeof at), 3) }) { return missing; }',
    'read()',
    3,
    '',
    ['function'],
    'delete Array.prototype.at;',
  ],
  [
    'later catch declarator observes method',
    'try { throw [1]; } catch (arr) { let { at } = arr, seen = typeof at; return seen; }',
    'read()',
    'function',
    '',
    [],
    'delete Array.prototype.at;',
  ],
  [
    'inner instance read follows an earlier default',
    'function consume({ before = changeMethod(), row: { at } } = { row: [1] }) { '
    + 'return at.call([2], 0); } return consume();',
    'read()',
    13,
    'globalThis.changeMethod = () => { effects.push("before"); Array.prototype.at = () => 13; };',
    ['before'],
    'delete Array.prototype.at;',
  ],
  [
    'factory parameter getter observes prior binding',
    'function build(probe) { return { math: Math, get observed() { effects.push("get"); return probe(); } }; } '
    + 'function run(probe = () => typeof atanh, { math: { atanh }, observed } = build(probe)) { return observed; } return run();',
    'read()',
    'function',
    '',
    ['get'],
    'delete Math.atanh;',
  ],
  [
    'factory loop reads only reached element',
    'function build() { return { math: Math, get z() { effects.push("get"); return 3; } }; } '
    + 'for (const { x = effects.push("default"), math: { atanh }, z } of [build(), build()]) { return [atanh(0), z]; }',
    'read()',
    [0, 3],
    '',
    ['default', 'get'],
    'delete Math.atanh;',
  ],
  [
    'selected parameter preserves external prefix',
    'function run({ of } = (globalThis.marker, globalThis.Array) || Set) { return of(7)[0]; } return run();',
    'read()',
    7,
    'Object.defineProperty(globalThis, "marker", { get() { effects.push("marker"); } });',
    ['marker'],
    'delete Array.of;',
  ],
  [
    'local undefined triggers original default',
    '{ var undefined; } return (({ of } = (effects.push("default"), Array)) => of(7)[0])(undefined);',
    'read()',
    7,
    '',
    ['default'],
    'delete Array.of;',
  ],
  ...['usage-pure', 'usage-global'].map(method => [`void argument selects default ${ method }`, 'function note() { effects.push("arg"); } '
    + 'const groups = (({ groupBy } = Object) => groupBy([1, 2], n => n))(flag ? Map : void note()); '
    + 'return flag ? groups.size : groups[1];', '[read(false), read(true)]', [[1], 2], '', ['arg'], 'delete Object.groupBy; delete Map.groupBy;', method]),
  [
    'paired slot and default both supply statics',
    'const slot = flag ? Object : undefined; const [{ groupBy } = Map] = [slot]; '
    + 'const groups = groupBy([1], n => n); return flag ? groups[1] : groups.get(1);',
    '[read(false), read(true)]',
    [[1], [1]],
    '',
    [],
    'delete Map.groupBy; delete Object.groupBy;',
    'usage-global',
  ],
  ['strict for-of writes only on reached iterations', 'function assign(rows) { let n = 0; for (Iterator of rows) n++; return n; } '
    + 'return [assign([]), assign([4])];', 'read()', [0, 1], '', [], 'delete globalThis.Iterator;', 'usage-global'],
  ['dynamic projection keeps its own receiver', 'function key() { effects.push("key"); return "C"; } const registry = { C: { groupBy() { return 11; } } }; '
    + 'const { [key()]: { groupBy } } = registry; return groupBy();', 'read()', 11, '', ['key'], 'delete Map.groupBy;', 'usage-global'],
  [
    'factory slot with local constructor alias',
    'function registry() { const Collection = Map; return { Collection }; } '
    + 'const { Collection: { groupBy } } = registry(); return groupBy([3], String).get("3");',
    'read()',
    [3],
    '',
    [],
    'delete Map.groupBy;',
    'usage-global',
  ],
  [
    'body pattern follows parameter slot',
    'return (function (incoming) { const { k: { values } } = incoming; return values({ x: 17 }); })({ k: Object });',
    'read()',
    [17],
    '',
    [],
    'delete Object.values;',
    'usage-global',
  ],
  [
    'argument instance and static default',
    'function run([{ entries }] = [Object]) { return entries; } '
    + 'return [run([[1, 2]]).call([2]).next().value, run()({ k: 7 })];',
    'read()',
    [[0, 2], [['k', 7]]],
    '',
    [],
    'delete Array.prototype.entries; delete Object.entries;',
    'usage-global',
  ],
  [
    'the getter selects a built-in constructor',
    'const cfg = { impl: undefined, get List() { return this.impl || Array; } }; const { List } = cfg; return List.from("ab");',
    'read()',
    ['a', 'b'],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a read before returning the constructor still executes',
    'const cfg = { get version() { effects.push("version"); }, get List() { this.version; return Array; } }; '
    + 'const { List } = cfg; return List.from("ab");',
    'read()',
    ['a', 'b'],
    '',
    ['version'],
    'delete Array.from;',
  ],
  [
    'a parameter getter retains its receiver at a computed key',
    'function key() { effects.push("key"); return "w"; } '
    + 'function run({ [key()]: { at } } = { v: 7, get w() { return [this.v]; } }) { return at.call([7], 0); } return run();',
    'read()',
    7,
    '',
    ['key'],
    'delete Array.prototype.at;',
  ],
  [
    'an iterator in an object supplies a string method',
    'let m, tail; const row = ["abc", 0]; row[Symbol.iterator] = function* () { yield "xyz"; yield 7; }; '
    + '({ w: [{ at: m }, tail] } = { w: row }); return [m.call("xyz", 1), tail];',
    'read()',
    ['y', 7],
    '',
    [],
    'delete String.prototype.at;',
  ],
  ...[
    'row[Symbol.iterator] = custom;',
    'const key = Symbol.iterator; row[key] = custom;',
    'Object.defineProperty(row, Symbol.iterator, { value: custom });',
    'Reflect.defineProperty(row, Symbol.iterator, { value: custom });',
    'Object.defineProperties(row, { [Symbol.iterator]: { value: custom } });',
    'Object.assign(row, { [Symbol.iterator]: custom });',
    'Reflect.set(row, Symbol.iterator, custom);',
  ].map(write => [
    `reassigned array with its own iterator/${ write }`,
    "let row = null; row = ['abc', [0]]; function * custom() { yield 'xyz'; yield 'hello'; } "
    + `${ write } const [, second] = row; return second.at(0);`,
    'read()',
    'h',
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
  ]),
  [
    'iterator on a property of a reassigned object',
    "let box = null; box = { row: ['abc', [0]] }; box.row[Symbol.iterator] = function * () { yield 'xyz'; yield 'hello'; }; "
    + 'const { row: [, second] } = box; return second.at(0);',
    'read()',
    'h',
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
  ],
  [
    'iterator on a nested row',
    "let rows = null; rows = [['abc']]; rows[0][Symbol.iterator] = function * () { yield [7]; }; "
    + 'const [[value]] = rows; return value.at(0);',
    'read()',
    7,
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
  ],
  ...['let rows = null; rows =', 'const rows ='].flatMap(declare => [
    ["[['abc']]", 'rows[0]', '[value] of rows', 'value.at(0)'],
    ["{ rows: [['abc']] }", 'rows.rows[0]', '[value] of rows.rows', 'value.at(0)'],
    ["{ rows: [['abc']] }", 'rows.rows[0]', '[{ at }] of rows.rows', 'at.call([7], 0)'],
    ["[{ row: ['abc'] }]", 'rows[0].row', '{ row: [value] } of rows', 'value.at(0)'],
    ["[['abc']]", 'rows[0]', '[{ at }] of rows', 'at.call([7], 0)'],
  ].map(([init, target, head, result]) => [
    `iterator installed through the iterable/${ declare }/${ head }`,
    `${ declare } ${ init }; ${ target }[Symbol.iterator] = function * () { yield [7]; }; `
    + `for (const ${ head }) return ${ result };`,
    'read()',
    7,
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
  ])),
  ...[
    'item.row[Symbol.iterator] = custom; for (const { row: [value] } of [item]) return value.at(0);',
    'Object.defineProperty(item.row, Symbol.iterator, { value: custom }); '
    + 'const rows = [item]; for (const { row: [value] } of rows) return value.at(0);',
  ].map(body => [
    `iterator installed through a reassigned element/${ body }`,
    `let item = null; item = { row: ['abc'] }; function * custom() { yield [7]; } ${ body }`,
    'read()',
    7,
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
  ]),
  ...['let rows = null; rows =', 'const rows ='].map(declare => [
    `iterator installed on the second row/${ declare }`,
    `${ declare } [['abc'], ['def']]; Object.defineProperty(rows[1], Symbol.iterator, { value: function * () { yield [7]; } }); `
    + 'const result = []; for (const [value] of rows) result.push(value.at(0)); return result;',
    'read()',
    ['a', 7],
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
  ]),
  [
    'reassigned array with its own iterator in a loop',
    "let row = null; row = ['abc']; row[Symbol.iterator] = function * () { yield [7]; }; "
    + 'for (const [value] of [row]) return value.at(0);',
    'read()',
    7,
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
  ],
  ...[false, true].map(disabledFirst => {
    const enabled = 'from: served,';
    const disabled = '// core-js-disable-next-line\nfrom: raw,';
    const slots = disabledFirst ? [disabled, enabled] : [enabled, disabled];
    return [
      `repeated parameter key with the ${ disabledFirst ? 'first' : 'second' } read disabled`,
      `function pick({\n${ slots.join('\n') }\nof } = Array) { return [served, raw, of]; } `
      + 'const [served, raw, of] = pick(); const actual = pick(user); '
      + 'return [served("ab"), raw === after, of(7), actual];',
      'read(false, { get from() { effects.push("get"); return effects.length; }, of: 3 }, Array.from)',
      [['a', 'b'], true, [7], disabledFirst ? [2, 1, 3] : [1, 2, 3]],
      '',
      ['get', 'get'],
      'delete Array.from; delete Array.of;',
    ];
  }),
  [
    'a nested iterator sees the first assignment before the next yield',
    'const box = { rows: [[7], 0] }; let method, tail; '
    + 'box.rows[Symbol.iterator] = function* () { yield { at: () => 99 }; effects.push(typeof method); yield 1; }; '
    + '({ rows: [{ at: method }, tail] } = box); return [method.call([7], 0), tail];',
    'read()',
    [99, 1],
    '',
    ['function'],
    'delete Array.prototype.at;',
  ],
  [
    'array iterator observes the assigned method before the next value',
    'let method, tail; const row = [{ at() { return 7; } }, 0]; '
    + 'row[Symbol.iterator] = function* () { yield { at() { return 7; } }; effects.push(typeof method); yield 9; }; '
    + '({ w: [{ at: method }, tail] } = { w: row }); return [method(), tail];',
    'read()',
    [7, 9],
    '',
    ['function'],
    'delete Array.prototype.at;',
  ],
  [
    'array iterator observes the initialized method before the next value',
    'const row = [[7], 0]; '
    + 'row[Symbol.iterator] = function* () { yield { at() { return 7; } }; effects.push(typeof method); yield 9; }; '
    + 'const [{ at: method }, tail] = row; return [method(), tail];',
    'read()',
    [7, 9],
    '',
    ['function'],
    'delete Array.prototype.at;',
  ],
  [
    'a synchronous pattern ignores the asynchronous iterator',
    'let method, tail; const row = [[7], 0]; '
    + 'row[Symbol.asyncIterator] = async function* () { effects.push("called"); yield [9]; }; '
    + '({ w: [{ at: method }, tail] } = { w: row }); return [method.call([7], 0), tail];',
    'read()',
    [7, 0],
    '',
    [],
    'delete Array.prototype.at;',
  ],
  [
    'a string property named Symbol.iterator keeps ordinary array iteration',
    'let method, tail; const row = [[7], 0]; '
    + 'row["Symbol.iterator"] = function* () { effects.push("called"); yield [9]; }; '
    + '({ w: [{ at: method }, tail] } = { w: row }); return [method.call([7], 0), tail];',
    'read()',
    [7, 0],
    '',
    [],
    'delete Array.prototype.at;',
  ],
  [
    'array constructor in supplied parameter slot',
    'function run([{ from } = Array]) { return from; } '
    + 'return [run([Array])([1]), run([])([2]), run([undefined])([3]), run([{ from: () => 4 }])()];',
    'read()',
    [[1], [2], [3], 4],
    '',
    [],
    'delete Array.from;',
  ],
  ...[
    ['free name after receiver', 'function run({ at }, { value }) { return at.call([2], 0); } return run([1], settings);'],
    ['free name in a later object argument', 'function run({ at }, other) { return at.call([2], 0); } return run([1], { row: settings });'],
    ['effectful sibling of default receiver', 'function run({ row: { at } } = { row: [1], ignored: settings }, { value }) { return at.call([2], 0); } '
      + 'return run(undefined, {});'],
  ].map(([name, body]) => [
    name,
    body,
    'read()',
    7,
    'Object.defineProperty(globalThis, "settings", { get() { effects.push("settings"); Array.prototype.at = function () { effects.push("at"); return 7; }; return {}; } });',
    ['settings', 'at'],
    'delete Array.prototype.at;',
  ]),
];

const base = path.join(import.meta.dirname, '../transpiler-differential/tmp');
await fs.ensureDir(base);
const directory = await fs.mkdtemp(path.join(base, 'object-order-'));
try {
  let index = 0;
  for (const [name, body, call, expected, setup = '', effects = [], strip = '', method = 'usage-pure'] of cases) {
    const source = scenarioSource(`export function read(flag, user, after) { ${ body } }`);
    for (const [host, code] of await outputs(source, method)) {
      if (repeatsDefaultPass(host)) continue;
      const file = path.join(directory, `subject-${ index++ }.mjs`);
      await fs.writeFile(file, code);
      for (const removed of host === 'native' || !strip ? [false] : [false, true]) {
        const driver = path.join(directory, `driver-${ index++ }.mjs`);
        // Node initializes fetch through undici, which itself uses Object.fromEntries.
        const warm = strip.includes('Object.fromEntries') ? 'void globalThis.Headers;' : '';
        await fs.writeFile(driver, `export const effects = globalThis.effects = []; ${ warm } ${ removed ? strip : '' }
          ${ setup }
          const { read } = await import(${ JSON.stringify(pathToFileURL(file).href) });
          export const r = ${ call };`);
        check(
          `${ name }/${ host }/${ removed }`,
          await runInWorker(driver, { strip: false }),
          `OK|${ JSON.stringify(expected) }|${ JSON.stringify(effects) }`,
        );
      }
    }
  }
  // Babel publishes an exported namespace pattern after its last binding, including
  // when a getter observes the namespace object during destructuring.
  const ns = scenarioSource(`export const effects: string[] = [];
    namespace N {
      export const lead = 17, { array: { at: first }, realm: { WeakSet: Value }, tail } = {
        array: [41],
        get realm() { effects.push(typeof N.lead, typeof first, typeof N.first); return globalThis; },
        get tail() { effects.push(typeof Value, typeof N.Value); return 3; },
      }, end = typeof N.first, {} = (effects.push('empty:' + typeof N.tail), {});
    }
    export const r = [typeof N.first, typeof N.Value, N.tail, N.end, Object.keys(N)];`);
  const lower = requireBabel('@babel/plugin-transform-typescript').default;
  for (const name of ['Array', 'key', 'Other']) {
    const slot = name === 'key' ? '[key]' : 'from';
    const input = scenarioSource(`const key = 'from';
      export function read({
        ${ slot }: first,
        // core-js-disable-next-line -- keep the second read native
        ${ slot }: second,
      } = Array) {
        enum ${ name } { A = 1 }
        return [typeof first, typeof second, ${ name }.A];
      }`);
    for (const [host, code] of await outputs(input, 'usage-pure', false, true)) {
      if (repeatsDefaultPass(host)) continue;
      const result = await transformAsync(code, { filename: 'parameter.ts', configFile: false, babelrc: false, plugins: [lower] });
      const file = path.join(directory, `parameter-${ name }-${ host }.mjs`);
      await fs.writeFile(file, `${ result.code }\nexport const r = read(); export const effects = [];`);
      check(`parameter scope/${ name }/${ host }`, await runInWorker(file, { strip: false }), 'OK|["function","function",1]|[]');
    }
  }
  for (const [host, source] of await outputs(ns, 'usage-pure', false, true)) {
    const result = await transformAsync(source, { filename: 'namespace.ts', configFile: false, babelrc: false, plugins: [lower] });
    const file = path.join(directory, `namespace-${ host }.mjs`);
    await fs.writeFile(file, result.code);
    check(
      `namespace publication/${ host }`,
      await runInWorker(file, { strip: false }),
      'OK|["function","function",3,"undefined",["lead","end","tail","first","Value"]]|["undefined","function","undefined","function","undefined","empty:undefined"]',
    );
    if (host !== 'native') {
      const driver = path.join(directory, `namespace-stripped-${ host }.mjs`);
      await fs.writeFile(driver, `delete Array.prototype.at; delete globalThis.WeakSet;
        const ns = await import(${ JSON.stringify(pathToFileURL(file).href) });
        export const r = ns.r; export const effects = ns.effects;`);
      check(
        `namespace stripped/${ host }`,
        await runInWorker(driver, { strip: false }),
        'OK|["function","function",3,"undefined",["lead","end","tail","first","Value"]]|["undefined","function","undefined","function","undefined","empty:undefined"]',
      );
    }
  }
} finally {
  try {
    await fs.remove(directory);
  } catch (error) {
    console.error(error);
  }
}
finish();
