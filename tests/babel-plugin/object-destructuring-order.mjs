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
async function outputs(source, method, script = false, typescript = false, overrides = {}) {
  const options = { method, version: '4.0', targets: { ie: 11 }, ...overrides };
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

// The generated key capture and rest copy need the same builtins, even on a second pass.
const ownKeys = 'reflect/own-keys';
const descriptors = ['object/define-property', 'object/get-own-property-descriptor'];
for (const [label, options, setup, imports] of [
  ['modern', { targets: { chrome: 130 } }, '', []],
  ['partial', { targets: { chrome: 50 } }, '', descriptors],
  ['included', { targets: { chrome: 130 }, include: [ownKeys] }, '', [ownKeys]],
  ['namespace', { targets: { chrome: 130 }, include: ['reflect/namespace'] }, '', [ownKeys]],
  ['shadowed Reflect', { targets: { chrome: 130 } }, 'const Reflect = null;', [ownKeys]],
  ['shadowed Object', { targets: { chrome: 130 } }, 'const Object = null;', descriptors],
  ['patched method', { targets: { chrome: 130 } }, 'Reflect.ownKeys = custom;', [ownKeys]],
  ['unknown global write', { targets: { chrome: 130 } }, 'globalThis[key] = {};', [ownKeys, ...descriptors]],
  ['known global write', { targets: { chrome: 130 } }, 'globalThis.other = {};', []],
  ['legacy', { exclude: [ownKeys] }, '', [ownKeys, ...descriptors]],
]) {
  const source = `function copy(user, key) {
    ${ setup }
    const { Array: { fromAsync }, [key]: value, ...rest } = user || globalThis;
    return [fromAsync, value, rest];
  }`;
  for (const [host, code] of await outputs(source, 'usage-pure', false, false, options)) {
    if (host === 'native') continue;
    check(`rest imports/${ label }/${ host }/method`, code.includes('/array/from-async'), true);
    for (const entry of [ownKeys, ...descriptors]) {
      check(`rest imports/${ label }/${ host }/${ entry }`, code.includes(`/${ entry }`), imports.includes(entry));
    }
  }
}

// A user replacement does not turn a namespace read into a static import.
for (const [label, source, entry, typescript = false] of [
  [
    'selected Map',
    'const b = { C: flag ? Map : user }; if (other) b.C = custom; const C = b.C; C.groupBy([1], key);',
    '/map/group-by',
  ],
  [
    'selected Promise',
    'const b = { C: flag ? Promise : user }; if (other) b.C = custom; const C = b.C; C.try(fn);',
    '/promise/try',
  ],
  ['held Map', 'const b = { C: Map }; if (globalThis.flag) b.C = user; const C = b.C; C.groupBy([1], key);', '/map/group-by'],
  ['wrapped value', 'const b = { C: (Array) }; if (flag) b.C = Object; b.C.groupBy([1], key);', '/object/group-by'],
  ['cast value', 'const b = { C: Array as any }; if (flag) b.C = Object; b.C.groupBy([1], key);', '/object/group-by', true],
  ['nested value', 'const b = { x: { C: Array } }; if (flag) b.x.C = Object; const C = b.x.C; C.groupBy([1], key);', '/object/group-by'],
  ['wrapped Array', 'const b = ({ C: Array }); if (globalThis.flag) b.C = Object; b.C.groupBy([1], key);', '/object/group-by'],
]) {
  for (const [host, code] of await outputs(typescript ? scenarioSource(source) : source, 'usage-pure', false, typescript)) {
    if (host !== 'native') check(`written namespace/${ label }/${ host }`, code.includes(entry), false);
  }
}

// A known reader of the holder does not change the row shared with this.rows.
for (const method of ['usage-pure', 'usage-global']) for (const read of ['Object.keys((b))', 'Array.isArray(b)', 'Reflect.ownKeys(b)']) {
  const source = `class G { rows = [["ab"]]; run() {
    const row = this.rows[0], b = {}; b.row = row; ${ read }; return this.rows[0][0].at(0);
  } } new G().run();`;
  for (const [host, code] of await outputs(source, method)) {
    if (host === 'native') continue;
    const label = `shared row after ${ read }/${ method }/${ host }`;
    check(label, code.includes(method === 'usage-pure' ? '/string/instance/at' : '/es.string.at'), true);
    check(`${ label }/array`, code.includes(method === 'usage-pure' ? '/actual/instance/at' : '/es.array.at'), false);
  }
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

for (const [host, code] of await outputs(
  'function read(flag) { const rows = [Array]; const a = flag ? rows : [Array]; '
  + 'const b = a.filter(Boolean); return [b.length, rows[0].from("ab")]; }',
  'usage-pure',
)) {
  if (host !== 'native') check(`Boolean keeps the original constructor/${ host }`, /===\s*Array\b/.test(code), false);
}

const cases = [
  [
    'constant computed names select both the constructor and its static',
    'const a = "Array", b = "Map", f = "from", g = "groupBy"; '
    + 'const { [a]: { [f]: from }, [b]: { [g]: groupBy }, [after]: x } = flag ? globalThis : user; '
    + 'return [from([7]), typeof groupBy([7], String), x];',
    '[read(false, custom, "x"), read(true, custom, "x")]',
    [[42, 'number', 9], [[7], 'object', '__undefined__']],
    'const custom = { Array: { from: () => 42 }, Map: { groupBy: () => 77 }, x: 9 };',
    [],
    'delete Array.from; delete Map.groupBy;',
  ],
  [
    'a computed static after a dynamic key keeps the selected method in a branch',
    'const method = "groupBy"; if (user) var { [after]: value, Map: { [method]: group } } = flag ? globalThis : user; '
    + 'return [value, typeof group([7], String)];',
    '[read(false, { Map: { groupBy: () => 77 }, x: 9 }, "x"), read(true, {}, "x")]',
    [[9, 'number'], ['__undefined__', 'object']],
    '',
    [],
    'delete Map.groupBy;',
  ],
  ...[
    '[(after(), "Array")]: { from }, ...rest',
    '[(after(), "Map")]: { groupBy }, Array: { from }, [flag]: x',
    '[(after(), "Array")]: { from }, Map: { groupBy }, [flag]: x',
  ].map(pattern => [
    `a nullish receiver throws before the first computed constructor key: ${ pattern }`,
    `try { const { ${ pattern } } = flag ? globalThis : user; return typeof from; } catch (error) { return error.name; }`,
    '[read(false, null, boom), read(false, undefined, boom), read(false, {}, boom)]',
    ['TypeError', 'TypeError', 'RangeError'],
    'function boom() { effects.push("key"); throw new RangeError("boom"); }',
    ['key'],
  ]),
  [
    'a static after a computed key still reads the selected constructor',
    'const { [after]: value, Map: { groupBy, ...rest } } = flag ? globalThis : user; '
    + 'return [value, rest.extra, typeof groupBy([7], String)];',
    '[read(false, source, "x"), read(true, source, "x")]',
    [[9, 6, 'number'], ['__undefined__', '__undefined__', 'object']],
    'const source = { get x() { effects.push("key"); return 9; }, '
    + 'get Map() { effects.push("map"); return { groupBy: () => 77, extra: 6 }; } };',
    ['key', 'map'],
    'delete Map.groupBy;',
  ],
  [
    'a conditional assignment does not give a user method the return type of Array.from',
    'let value, from; ({ [after]: value, from } = flag ? Array : user); return from([7]).at(0);',
    '[read(false, { from: () => "abc" }, "x"), read(true, {}, "x")]',
    ['a', 7],
    '',
    [],
    'delete Array.from; delete String.prototype.at;',
  ],
  ...[
    ['before', 'const { Array: { from }, Map: { groupBy }, [after]: x } = flag ? globalThis : user;', ['array', 'map', 'x']],
    ['after', 'const { Map: { groupBy }, Array: { from }, 0: x } = flag ? globalThis : user;', ['map', 'array', 'x']],
    ['bodyless', 'if (user) var { Array: { from }, Map: { groupBy }, [after]: x } = flag ? globalThis : user;', ['array', 'map', 'x']],
    ['loop', 'for (const { Array: { from }, Map: { groupBy }, [after]: x } = flag ? globalThis : user; ;)', ['array', 'map', 'x']],
  ].map(([label, code, events]) => [
    `selected Array and Map keep their own methods and positions: ${ label }`,
    `${ code } return [from([7]), typeof groupBy([7], String), x];`,
    '[read(false, custom, "0"), read(true, custom, "0")]',
    [[42, 'number', 9], [[7], 'object', '__undefined__']],
    'const custom = { get Array() { effects.push("array"); return { from: () => 42 }; }, '
    + 'get Map() { effects.push("map"); return { groupBy: () => 77 }; }, get 0() { effects.push("x"); return 9; } };',
    events,
    'delete Array.from; delete Map.groupBy;',
  ]),
  [
    'the inner and outer rest copies keep both constructors and exclude their own reads',
    'const { Array: { from, ...inner }, Map: { groupBy }, ...outer } = flag ? globalThis : user; '
    + 'return [from([7]), typeof groupBy([7], String), inner.extra, outer.x, "from" in inner, "Array" in outer, "Map" in outer];',
    '[read(false, source), read(true, source)]',
    [[42, 'number', 5, 9, false, false, false], [[7], 'object', '__undefined__', '__undefined__', false, false, false]],
    'const source = { get Array() { effects.push("array"); '
    + 'return { from: () => 42, get extra() { effects.push("inner"); return 5; } }; }, '
    + 'get Map() { effects.push("map"); return { groupBy: () => 77 }; }, get x() { effects.push("outer"); return 9; } };',
    ['array', 'inner', 'map', 'outer'],
    'delete Array.from; delete Map.groupBy;',
  ],
  [
    'a nested settings object beside the constructor preserves the selected method',
    'for (const { options: { debug }, Array: { from }, [after]: value } = flag ? globalThis : user; ;) '
    + 'return [debug, from([7]), value];',
    '[read(false, { options: { debug: true }, Array: { from: () => 42 }, x: 9 }, "x"), read(true, {}, "x")]',
    [[true, 42, 9], [false, [7], '__undefined__']],
    'globalThis.options = { debug: false };',
    [],
    'delete Array.from;',
  ],
  ...[
    ['declaration', 'const', ';'],
    ['bodyless declaration', 'if (user) var', ';'],
    ['bodyless sibling', 'if (user) var n = 1,', ';'],
    ['loop', 'for (const', '; ;)'],
  ].map(([label, head, end]) => [
    `a guarded default between two instance reads in a ${ label }`,
    `let M = flag ? Array : user; ${ head } { at, of = (M = after, 9), name, extra } = M${ end } return [typeof at, of, name, extra];`,
    'read(false, source, null)',
    ['function', 9, 'own', 7],
    'const source = { get at() { effects.push("at"); return () => 1; }, get of() { effects.push("of"); }, '
    + 'get name() { effects.push("name"); return "own"; }, get extra() { effects.push("extra"); return 7; } };',
    ['at', 'of', 'name', 'extra'],
  ]),
  [
    'a native property before the final instance read keeps its original receiver',
    'let M = flag ? Array : user; const { at, of = (M = after, 9), extra, name } = M; return [typeof at, of, extra, name];',
    'read(false, { at() {}, extra: 7, name: "own" }, null)',
    ['function', 9, 7, 'own'],
  ],
  ...['M = {}', '{ x: M } = { x: {} }', '[M] = [{}]'].map(write => [
    `a queued assignment keeps its receiver across a default with ${ write }`,
    'let M = flag ? Array : user; let first, method, tail; '
    + `({ name: first, of: method = (${ write }, 9), from: tail } = M); return [first, typeof method, tail([7])];`,
    '[read(false, source), read(true)]',
    [['own', 'number', 77], ['Array', 'function', [7]]],
    'const source = { get name() { effects.push("name"); return "own"; }, get of() { effects.push("of"); }, '
    + 'get from() { effects.push("from"); return () => 77; } };',
    ['name', 'of', 'from'],
    'delete Array.from; delete Array.of;',
  ]),
  [
    'a second queued instance default can reassign the receiver before the first static guard',
    'let M = flag ? Array : user; let name, at, of, from; '
    + '({ name, at = (M = {}, 9), of, from } = M); return [name, at, of, from];',
    'read(false, source)',
    ['own', 9, 44, 77],
    'const source = { get name() { effects.push("name"); return "own"; }, get at() { effects.push("at"); }, '
    + 'get of() { effects.push("of"); return 44; }, get from() { effects.push("from"); return 77; } };',
    ['name', 'at', 'of', 'from'],
  ],
  ...['name, ', ''].map(lead => [
    `a detached guard preserves a second static ${ lead ? 'after' : 'without' } an instance read`,
    'let M = flag ? Array : user; let name, of, from, extra; '
    + `({ ${ lead }of = (M = {}, 9), from, extra } = M); return [typeof of, from([7]), extra];`,
    '[read(false, { name: "own", from: () => 42, extra: 8 }), read(true)]',
    [['number', 42, 8], ['function', [7], '__undefined__']],
    '',
    [],
    'delete Array.from;',
  ]),
  [
    'a selected realm inside an array keeps the object pattern on its own level',
    'const [{ Map: { groupBy }, [after]: value }] = [flag ? globalThis : user]; return [typeof groupBy, value];',
    '[read(false, { Map: { groupBy: 42 }, extra: 5 }, "extra"), read(true, {}, "extra")]',
    [['number', 5], ['function', '__undefined__']],
  ],
  [
    'a selected symbol constructor carries the well-known key beside an outer rest',
    'const { Symbol: { match }, ...rest } = flag ? globalThis : user; return [typeof match, rest.extra];',
    '[read(false, { Symbol: { match: 42 }, extra: 5 }), read(true)]',
    [['number', 5], ['symbol', '__undefined__']],
  ],
  [
    'a selected map constructor carries its static beside an inner rest',
    'const { Map: { groupBy, ...rest } } = flag ? globalThis : user; return [typeof groupBy, rest.extra, "groupBy" in rest];',
    '[read(false, { Map: { groupBy: 42, extra: 5 } }), read(true)]',
    [['number', 5, false], ['function', '__undefined__', false]],
    '',
    [],
    'delete Map.groupBy;',
  ],
  [
    'a detached declaration keeps the static after a second instance read',
    'let M = flag ? Array : user; const { at, of = (M = after, 9), name, from } = M; return [typeof of, name, from([7])];',
    '[read(false, { name: "own", from: () => 42 }, null), read(true)]',
    [['number', 'own', 42], ['function', 'Array', [7]]],
    '',
    [],
    'delete Array.from;',
  ],
  ...[
    ['declaration', 'const { name: label, of = (C = other, 9), extra } = C;'],
    ['assignment', 'let label, of, extra; ({ name: label, of = (C = other, 9), extra } = C);'],
    ['bodyless declaration', 'if (user) var { name: label, of = (C = other, 9), extra } = C;'],
    ['bodyless siblings', 'if (user) var n = 1, { name: label, of = (C = other, 9), extra } = C;'],
  ].map(([label, code]) => [
    `an earlier default rebinds the source of a guarded ${ label }`,
    `const other = { extra: 0 }; let C = flag ? Array : user; ${ code } return [label, of, extra];`,
    'read(false, { name: "own", extra: 7 })',
    ['own', 9, 7],
  ]),
  ...[
    ['header', 'for (const { Array: { from }, ...rest } = flag ? globalThis : user; ;) return [from([7]), rest.x];'],
    ['assignment', 'let from, rest; ({ Array: { from }, ...rest } = flag ? globalThis : user); return [from([7]), rest.x];'],
    ['pattern with a numeric sibling', 'const { Array: { from }, 0: first, ...rest } = flag ? globalThis : user; return [from([7]), rest.x];'],
    ['prefix', 'const { Array: { from }, ...rest } = (effects.push("prefix"), flag ? globalThis : user); return [from([7]), rest.x];'],
  ].map(([label, code]) => [
    `read the selected method before copying rest in the ${ label }`,
    code,
    '[read(false, custom), read(true, custom)]',
    [[42, 3], [[7], '__undefined__']],
    'const custom = { get Array() { effects.push("ctor"); return { get from() { effects.push("method"); return () => 42; } }; }, '
    + 'get x() { effects.push("rest"); return 3; } };',
    label === 'prefix' ? ['prefix', 'ctor', 'method', 'rest', 'prefix'] : ['ctor', 'method', 'rest'],
    'delete Array.from;',
  ]),
  [
    'selected realm with an absent constructor and a computed sibling',
    'for (const { Iterator: { from }, [after]: value } = flag ? globalThis : user; ;) return [typeof from, value];',
    '[read(false, { Iterator: { from: 42 }, extra: 5 }, "extra"), read(true, {}, "extra")]',
    [['number', 5], ['function', '__undefined__']],
    '',
    [],
    'delete globalThis.Iterator;',
  ],
  [
    'retained iterator constructor in a branch container',
    'const { from, extra } = flag ? [Iterator][0] : Set; return [typeof from, extra];',
    'read(true)',
    ['function', '__undefined__'],
    '',
    [],
    'delete globalThis.Iterator;',
  ],
  ...[
    ['both defaults', 'const [{ a: { b: { [(effects.push("key"), "c")]: v, at: x } = {} } = {}, d: w }] = [flag ? user : after];'],
    ['outer default', 'const [{ a: { b: { [(effects.push("key"), "c")]: v, at: x } } = {}, d: w }] = [flag ? user : after];'],
    ['inner default', 'const [{ a: { b: { [(effects.push("key"), "c")]: v, at: x } = {} }, d: w }] = [flag ? user : after];'],
    ['plain key', 'const [{ a: { b: { c: v, at: x } = {} } = {}, d: w }] = [flag ? user : after];'],
  ].map(([label, code]) => [
    `selected array element with ${ label }`,
    `${ code } return [v, x.call([7], 0), w];`,
    'read(true, { a: { b: Object.assign([1], { c: 2 }) }, d: 3 }, {})',
    [2, 7, 3],
    '',
    label === 'plain key' ? [] : ['key'],
    'delete Array.prototype.at;',
  ]),
  ...[
    ['parenthesized alias', 'const c = { row: ["abc"] }; let row; ({ row } = c); c.row[0] = [7]; return (row)[0].at(0);'],
    ['selection between names', 'const a = ["abc"], b = ["def"]; a[0] = [7]; const row = user ? (b) : (a); return row[0].at(0);'],
    [
      'a returned literal in an arrow',
      'let a, result; const make = () => ({ rows: (a = ["abc", "def"]) }); '
      + 'for (const x of make().rows) { result = x.at(0); a[1] = [7]; } return result;',
    ],
    ...[
      'const [row] = this.rows; row[0] = [7];',
      'for (const row of this.rows) row[0] = [7];',
      'this.rows.forEach(row => { row[0] = [7]; });',
      'function patch(row) { row[0] = [7]; } patch(this.rows[0]);',
      'this.rows.at(0)[0] = [7];',
      'const copy = this.rows.slice(); copy[0][0] = [7];',
      'this.rows.slice()[0][0] = [7];',
      'this.rows.slice().at(0)[0] = [7];',
      'this.rows.filter(row => row.length > 0)[0][0] = [7];',
      'Object.values(this.rows)[0][0] = [7];',
      'const row = this.rows[0], list = [row]; for (const x of list) x[0] = [7];',
      'const row = this.rows[0], list = [row]; for (const x of list) x.unshift([7]);',
      'const row = this.rows[0], list = [[row]]; for (const x of list) x[0][0] = [7];',
      'const row = this.rows[0], list = [{ row }]; for (const { row: x } of list) x[0] = [7];',
      'const row = this.rows[0], list = [[row]]; list.forEach(([x]) => { x[0] = [7]; });',
      'const row = this.rows[0], list = [{ row }]; let x; for (x of list) x.row[0] = [7];',
      'const row = this.rows[0], box = { row }, list = [box]; for (const x of list) { const a = [x.row]; a[0][0] = [7]; }',
      'const row = this.rows[0], box = { row }, list = [box]; for (const b of list) b.row[0] = [7];',
      'const row = this.rows[0], box = { row }, list = [box]; list.forEach(b => { b.row[0] = [7]; });',
      'const row = this.rows[0], box = { row }, list = [box]; function set(b) { b.row[0] = [7]; } for (const b of list) set(b);',
      'const row = this.rows[0]; const b = { row }, outer = { b }; function set(o) { o.b.row[0] = [7]; } set(outer);',
      'const row = this.rows[0]; const inner = { row }; const outer = { inner }; outer.inner.row[0] = [7];',
      'const row = this.rows[0]; const box = {}; box.row = row; box.row[0] = [7];',
      'const list = this.rows; const copy = [...list]; copy[0][0] = [7];',
      'for (const row of this.rows) { const box = { row }; const outer = [box]; outer[0].row[0] = [7]; }',
      'for (const [, row] of Object.entries(this.rows)) row[0] = [7];',
      'Array.of(this.rows)[0][0][0] = [7];',
      'for (const row of Iterator.from(this.rows)) row[0] = [7];',
      'const step = this.rows.values().next(); function set(s) { s.value[0] = [7]; } set(step);',
      'const { value } = this.rows.entries().next(); value.reverse(); value[0][0] = [7];',
      'const row = this.rows[0]; const box = { row }; box.row[0] = [7];',
      'for (const row of this.rows.values()) row[0] = [7];',
      'const row = this.rows[0] || []; row[0] = [7];',
      'const copy = [...this.rows]; copy[0][0] = [7];',
      'this.rows[0].splice(0, 1, [7]);',
      'this.rows.at(0).unshift([7]);',
      'this.rows.map(row => { row[0] = [7]; });',
      'this.rows.forEach((v, i, list) => { list[i] = [[7]]; });',
      'const row = this.rows[0]; row.unshift([7]);',
      'for (var row of this.rows) row[0] = [7];',
      'let row; for (row of this.rows) row[0] = [7];',
      'const [row = []] = this.rows; row[0] = [7];',
      'const [...copy] = this.rows; copy[0][0] = [7];',
      'const { value } = this.rows.values().next(); value[0] = [7];',
      'const { value: [, row] } = this.rows.entries().next(); row[0] = [7];',
      'const n = this.rows.entries().next(); n.value[1][0] = [7];',
    ].map(write => [
      `reading a cell in the writing method after ${ write }`,
      `class G { rows = [["abc"]]; run() { ${ write } return this.rows[0][0].at(0); } } return new G().run();`,
    ]),
    [
      'a callback hands a row from an object method to a writer',
      'const g = { rows: [["abc"]], run(f) { this.rows.forEach(row => f(row)); return this.rows[0][0].at(0); } }; '
      + 'return g.run(row => { row[0] = [7]; });',
    ],
    [
      'a different instance calls the nested reader after many calls',
      'class G { rows = [["abc"]]; first() { return this.rows[0][0].at(0); } get() { return this.first(); } } '
      + `const x = new G(), y = new G(); ${ 'x.get();'.repeat(65) } y.rows[0][0] = [7]; return y.get();`,
    ],
    [
      'a discarded method result still runs the override',
      'class G { rows = [["abc"]]; peek() { return this.rows; } run() { this.peek(); return this.rows[0][0].at(0); } } '
      + 'class H extends G { peek() { this.rows[0][0] = [7]; } } return new H().run();',
    ],
    ...[
      'g.copy()[0][0] = [7];',
      'const copy = g.copy(); copy[0][0] = [7];',
      'function patch(copy) { copy[0][0] = [7]; } patch(g.copy());',
    ].map(write => [
      `a copy returned by a method shares the row after ${ write }`,
      'class G { rows = [["abc"]]; copy() { return this.rows.slice(); } read() { return this.rows[0][0].at(0); } } '
      + `const g = new G(); ${ write } return g.read();`,
    ]),
    [
      'a deferred copy handed out by a nested arrow',
      'let saved; class G { rows = [["abc"]]; take() { saved = () => { return this.rows.slice(); }; } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.take(); saved()[0][0] = [7]; return g.read();',
    ],
    [
      'an inherited conversion hook can change array elements',
      'Array.prototype.toJSON = function () { this[0][0] = [7]; return ""; }; '
      + 'class G { rows = [["abc"]]; run() { JSON.stringify(this.rows); return this.rows[0][0].at(0); } } '
      + 'try { return new G().run(); } finally { delete Array.prototype.toJSON; }',
    ],
    ...[
      'this.peek()[0][0] = [7];',
      'this.copy()[0] = [[7]]; this.copy()[0][0] = [7];',
      'this.peek()[0] = [[7]];',
      'this.copy()[0][0] = [7];',
      'const c = this.copy(); c[0][0] = [7];',
      'this.wrap()[0][0] = [7];',
    ].map(write => [
      `another method observes a shared row after ${ write }`,
      'class G { rows = [["abc"]]; peek() { return this.rows; } copy() { return this.rows.slice(); } '
      + `wrap() { return this.copy(); } run() { ${ write } } read() { return this.rows[0][0].at(0); } } `
      + 'const g = new G(); g.run(); return g.read();',
    ]),
    [
      'a returned copy can leave through another method',
      'class G { rows = [["abc"]]; copy() { return this.rows.slice(); } wrap() { return this.copy(); } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.wrap()[0][0] = [7]; return g.read();',
    ],
    ...[
      ['field arrow', 'class G { rows = [["abc"]]; set = (() => { this.rows[0][0] = [7]; });', 'const g = new G(); g.set();'],
      ['returned copy', 'class G { rows = [["abc"]]; copy = () => this.rows.slice();', 'const g = new G(); g.copy()[0][0] = [7];'],
      ['static field arrow', 'class G { static rows = [["abc"]]; static set = () => { this.rows[0][0] = [7]; }; static', 'const g = G; g.set();'],
      [
        'detached static arrow',
        'class G { static rows = [["abc"]]; static set = () => { this.rows[0][0] = [7]; }; static',
        'const g = G; const { set } = g; set();',
      ],
    ].map(([label, head, write]) => [
      label,
      `${ head } read() { return this.rows[0][0].at(0); } } ${ write } return g.read();`,
    ]),
    [
      'a write after many stores on a different row',
      `class G {
        rows = [["abc"]];
        run() {
          const row = this.rows[0], other = ["x"], inner = { other, row }, outer = { inner };
          ${ 'outer.inner.other[0] = "b"; '.repeat(65) }
          outer.inner.row[0] = [7];
          return this.rows[0][0].at(0);
        }
      } return new G().run();`,
    ],
    [
      'a returned element can be changed through the calling method',
      'class G { rows = [["abc"]]; row() { return this.rows.at(0); } run() { this.row()[0] = [7]; } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.run(); return g.read();',
    ],
    [
      'a method delegates a write to an arrow field',
      'class G { rows = [["abc"]]; set = () => { this.rows[0][0] = [7]; }; run() { this.set(); } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.run(); return g.read();',
    ],
    [
      'inherited arrows see the fields of the actual instance',
      'class B { rows = [["abc"]]; set = () => { this.rows[0][0] = "7x"; }; } '
      + 'class A extends B {} class C extends B { rows = [[[7]]]; read() { return this.rows[0][0].at(0); } } '
      + 'new A().set(); const c = new C(); c.set(); return +c.read();',
    ],
    [
      'a getter alias keeps both indices',
      'class G { rows = [["abc", "def"]]; get peek() { return this.rows; } run() { const p = this.peek; p[0][1] = [7]; } '
      + 'read() { return this.rows[0][1].at(0); } } const g = new G(); g.run(); return g.read();',
    ],
    [
      'an inherited method reads an arrow field on the derived instance',
      'class B { peek = () => this.rows; run() { this.peek()[0][0] = [7]; } } '
      + 'class G extends B { rows = [["abc"]]; read() { return this.rows[0][0].at(0); } } '
      + 'const g = new G(); g.run(); return g.read();',
    ],
    [
      'a dynamic receiver key can name the field',
      'class G { rows = [["abc"]]; run(k) { this[k][0][0] = [7]; } read() { return this.rows[0][0].at(0); } } '
      + 'const g = new G(); g.run("rows"); return g.read();',
    ],
    [
      'a detached arrow calls a method which writes through a row alias',
      'class G { rows = [["abc"]]; h() { const row = this.rows[0]; row[0] = [7]; } run = () => this.h(); '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); const { run } = g; run(); return g.read();',
    ],
    [
      'a copy observes a write in another method of the same instance',
      'class G { rows = [["abc"]]; h() { this.rows[0][0] = [7]; } run() { this.h(); } '
      + 'read() { const a = this.rows.slice(); return a[0][0].at(0); } } const g = new G(); g.run(); return g.read();',
    ],
    [
      'a returned reference can change a second column',
      'class G { rows = [["abc", "def"]]; run() { this.rows[0][1] = [9]; return this.rows; } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.run()[0][0] = [7]; return g.read();',
    ],
    [
      'a getter forwards the result of a copying method',
      'class G { rows = [["abc"]]; copy() { return this.rows.slice(); } get wrap() { return this.copy(); } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.wrap[0][0] = [7]; return g.read();',
    ],
    [
      'an inherited caller runs the overridden writer',
      'class B { h() {} run() { this.h(); } } class G extends B { rows = [["abc"]]; h() { this.rows[0][0] = [7]; } '
      + 'read() { return this.rows[0][0].at(0); } } new B().run(); const g = new G(); g.run(); return g.read();',
    ],
    [
      'a helper returns a local alias of a field',
      'class G { rows = [["abc"]]; peek() { const r = this.rows; return r; } run() { this.peek()[0][0] = [7]; } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.run(); return g.read();',
    ],
    ...[
      ['shared row', 'const r = ["abc"];', '[r, r]', ''],
      ['later alias', '', '[["abc"], ["def"]]', 'g.rows[1] = g.rows[0];'],
    ].map(([label, setup, rows, alias]) => [
      `another index can hold the same row: ${ label }`,
      `${ setup } class G { rows = ${ rows }; h() { this.rows[1][0] = [7]; } run() { this.h(); } `
      + `read() { return this.rows[0][0].at(0); } } const g = new G(); ${ alias } g.run(); return g.read();`,
    ]),
    [
      'a replacement on one instance reaches the nested call',
      'class G { rows = [["abc"]]; h() {} run() { this.h(); } read() { return this.rows[0][0].at(0); } } '
      + 'new G().run(); const g = new G(); g.h = function () { this.rows[0][0] = [7]; }; g.run(); return g.read();',
    ],
    [
      'a detached inherited arrow calls the derived writer',
      'class B { h() {} run = () => this.h(); } class G extends B { rows = [["abc"]]; h() { this.rows[0][0] = [7]; } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); const { run } = g; run(); return g.read();',
    ],
    ...['super.h()', '(super.h)()', 'this.callWriter()'].map(call => [
      `a base method writes a row through ${ call }`,
      'class B { h() { this.rows[0][0] = [7]; } } class G extends B { rows = [["abc"]]; callWriter() { this.h(); } '
      + `run() { ${ call }; } read() { return this.rows[0][0].at(0); } } const g = new G(); g.run(); return g.read();`,
    ]),
    [
      'an assigned object literal owns the field read by its method',
      'let o; o = ({ rows: [["abc"]], read() { return this.rows[0][0].at(0); } }); o.rows[0][0] = [7]; return o.read();',
    ],
    ...[
      'for (let i = 0; i < 2; i++) { if (i) x[0] = [7]; for (x of list) {} }',
      'function step(write) { if (write) x[0] = [7]; for (x of list) {} } step(false); step(true);',
      'let i = 0; while (i++ < 2) if (i > 1) x[0] = [7]; else for (x of list) {}',
      'let i = 0; do if (i) x[0] = [7]; else for (x of list) {} while (++i < 2);',
    ].map(body => [
      `an outer binding retains the last selected row: ${ body }`,
      `class G { rows = [["abc"]]; run() { const row = this.rows[0], list = [row]; let x; ${ body } `
      + 'return this.rows[0][0].at(0); } } return new G().run();',
    ]),
    ...[
      'const copy = this.rows[0].slice(); return copy[1].at(0);',
      'const [, b] = this.rows[0]; return b.at(0);',
    ].map(read => [
      `a shorter row path still observes the write: ${ read }`,
      'class G { rows = [["abc", "def"]]; h() { this.rows[0][1] = [7]; } run() { this.h(); } '
      + `read() { ${ read } } } const g = new G(); g.run(); return g.read();`,
    ]),
    [
      'a write after the loop binding exceeds its list budget',
      `class G {
        rows = [["abc"]];
        run() {
          const row = this.rows[0];
          let x;
          ${ Array.from({ length: 65 }, (_, i) => `const l${ i } = [row];`).join(' ') }
          ${ Array.from({ length: 63 }, (_, i) => `for (x of l${ i + 1 }) {}`).join(' ') }
          if (flag) { for (x of l0) x[0] = "safe"; } else {
            for (x of l64) x[0] = [7];
            return this.rows[0][0].at(0);
          }
        }
      } return new G().run();`,
    ],
    ...[
      ['earlier call', 'ext(box);', 'x[1] = "z";', ''],
      ['computed store', 'box.row[i] = [7];', 'x[1] = "z";', ''],
      ['loop store', '', 'x[0] = [7];', ''],
      ['later call', '', 'x[0] = [7];', 'ext(box);'],
    ].map(([label, before, store, after]) => [
      `a row read in a loop after the list budget is exceeded: ${ label }`,
      `function ext(b) { b.row[0] = [7]; }
      class G {
        rows = [["abc"]];
        run(i) {
          const row = this.rows[0], box = { row };
          ${ before }
          let x;
          ${ Array.from({ length: 65 }, (_, i) => `const l${ i } = [row];`).join(' ') }
          ${ Array.from({ length: 64 }, (_, i) => `for (x of l${ i }) {}`).join(' ') }
          for (x of l64) ${ store }
          for (const [v] of [row]) return v.at(0);
          ${ after }
        }
      } return new G().run(0);`,
    ]),
    ...['row[k] = "after"', 'w[0][k] = "after"', 'row.reverse()'].map(after => [
      `a later write cannot date the earlier loop store: ${ after }`,
      `class G {
        rows = [["abc"]];
        run(k) {
          const row = this.rows[0], w = [row];
          let x;
          ${ Array.from({ length: 65 }, (_, i) => `const l${ i } = [row];`).join(' ') }
          ${ Array.from({ length: 64 }, (_, i) => `for (x of l${ i + 1 }) {}`).join(' ') }
          for (x of l0) x[0] = [7];
          const result = this.rows[0][0].at(0);
          if (flag) ${ after };
          return result;
        }
      } return new G().run(0);`,
    ]),
    ...['', 'static '].map(prefix => [
      `a nested super call bypasses the override: ${ prefix || 'instance' }`,
      `class B { ${ prefix }k() { this.rows[0][0] = [7]; } }
      class G extends B {
        ${ prefix }rows = [["abc"]];
        ${ prefix }k() {}
        ${ prefix }h() { super.k(); }
        ${ prefix }run() { this.h(); }
        ${ prefix }read() { return this.rows[0][0].at(0); }
      } const g = ${ prefix ? 'G' : 'new G()' }; g.run(); return g.read();`,
    ]),
    [
      'a detached arrow calls a method using super',
      'class B { k() { this.rows[0][0] = [7]; } } class G extends B { rows = [["abc"]]; k() {} h = () => super.k(); '
      + 'run = () => this.h(); read() { return this.rows[0][0].at(0); } } const s = new G(); const { run } = s; run(); return s.read();',
    ],
    [
      'a nested super call in an object literal',
      'const o = { __proto__: { k() { this.rows[0][0] = [7]; } }, rows: [["abc"]], k() {}, h() { super.k(); }, '
      + 'run() { this.h(); }, read() { return this.rows[0][0].at(0); } }; o.run(); return o.read();',
    ],
    ...['??=', '||=', '&&='].map(op => [
      `the method sees a write after logical assignment: ${ op }`,
      `let o${ op === '&&=' ? ' = true' : '' }; o ${ op } { rows: [["abc"]], read() { return this.rows[0][0].at(0); } };
      o.rows[0][0] = [7]; return o.read();`,
    ]),
    ...[
      ['different slots', Array.from({ length: 64 }, (_, i) => `box[${ i + 1 }] = "x";`).join(' ')],
      ['one slot', 'if (flag) box[0] = [7]; '.repeat(65)],
    ].map(([label, writes]) => [
      `a wrapper holds a copy after many writes to ${ label }`,
      `const box = ["abc"]; box[0] = [7]; ${ writes } const c = box.slice(); const wrap = [c]; return wrap[0][0].at(0);`,
    ]),
    [
      'super uses the fields of the receiver even when run is inherited',
      'class B { static other = 1; static k() { this.rows[0][0] = [7]; } static run() { this.h(); } } '
      + 'class G extends B { static rows = [["abc"]]; static k() {} static h() { super.k(); } '
      + 'static read() { return this.rows[0][0].at(0); } } G.run(); return G.read();',
    ],
    ...[
      ['row = a', 'row[0]'],
      ['rows = [a]', 'rows[0][0]'],
      ['#row = a', '#row[0]'],
      ['row = holder.a', 'row[0]'],
    ].flatMap(([field, cell]) => [
      [
        `two instances share a captured array: ${ field }`,
        `const a = ["abc"], holder = { a }; class G { ${ field }; mutate() { this.${ cell } = [7]; }
          read() { return this.${ cell }.at(0); } }
        const g = new G(), other = new G(); g.mutate(); return other.read();`,
      ],
      [
        `an unnamed instance reads a changed array: ${ field }`,
        `const a = ["abc"], holder = { a }; a[0] = [7];
        class G { ${ field }; read() { return this.${ cell }.at(0); } } return new G().read();`,
      ],
    ]),
    [
      'a fresh instance takes a snapshot after the change',
      'const a = ["abc"]; a[0] = [7]; class G { row = a.slice(); } return new G().row[0].at(0);',
    ],
    [
      'a nested method writes a row held by another instance',
      'const a = ["abc"]; class G { rows = [a]; run() { this.patch(); } patch() { this.rows[0][0] = [7]; } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(), other = new G(); g.run(); return other.read();',
    ],
    [
      'two objects share a captured array',
      'const a = ["abc"]; const x = { a, mutate() { this.a[0] = [7]; } }, y = { a, read() { return this.a[0].at(0); } }; '
      + 'x.mutate(); return y.read();',
    ],
    ...[
      ['set #x(v) { this.rows[0][0] = [7]; }', 'this.#x = 1;'],
      ['get #x() { this.rows[0][0] = [7]; return 1; }', 'void this.#x;'],
      ['#x = this.rows[0];', 'this.#x[0] = [7];'],
    ].map(([field, use]) => [
      `a private member can change another field: ${ use }`,
      `class G { rows = [["abc"]]; ${ field } run() { ${ use } } read() { return this.rows[0][0].at(0); } }
      const g = new G(); g.run(); return g.read();`,
    ]),
    [
      'a static holder is independent of the reading instance',
      'const a = ["abc"]; class Holder { static a = a; } class G { row = Holder.a; read() { return this.row[0].at(0); } } '
      + 'a[0] = [7]; return new G().read();',
    ],
    ...['g.row[0] = [7]', 'g.patch()', 'g.run()', 'g.row.unshift([7])'].map(write => [
      `a captured field belongs to the base class: ${ write }`,
      `const a = ["abc"]; class B { row = a; read() { return this.row[0].at(0); } }
      class G extends B { patch() { this.row[0] = [7]; } run() { this.patch(); } }
      const g = new G(), other = new G(); ${ write }; return other.read();`,
    ]),
    [
      'the called base method writes a captured private field',
      'const a = ["abc"]; class B { #row = a; patch() { this.#row[0] = [7]; } read() { return this.#row[0].at(0); } } '
      + 'class G extends B { run() { this.patch(); } } const g = new G(), other = new G(); g.run(); return other.read();',
    ],
    [
      'a nested array in parentheses holds the original row',
      'const a = ["abc"]; a[0] = [7]; class G { rows = [([a])]; read() { return this.rows[0][0][0].at(0); } } return new G().read();',
    ],
    ...['this.rows[i][0] = [7];', 'for (const row of this.rows) row[0] = [7];'].map(write => [
      `the shared row is selected at run time: ${ write }`,
      `const a = ["abc"]; class G { rows = [["x"], a]; patch(i) { ${ write } } read() { return this.rows[1][0].at(0); } }
      const g = new G(), other = new G(); g.patch(1); return other.read();`,
    ]),
    [
      'a dynamic write reaches the last captured row beyond the budget',
      `const a = ["abc"]; class G { rows = [${ '["x"],'.repeat(64) } a]; read() { return this.rows[64][0].at(0); } }
      function run(i) { const g = new G(), other = new G(); g.rows[i][0] = [7]; return other.read(); } return run(64);`,
    ],
    [
      'an iteration reads a changed row through a fresh receiver',
      'const a = ["abc"]; a[0] = [7]; class G { rows = [a]; read() { for (const row of this.rows) return row[0].at(0); } } '
      + 'return new G().read();',
    ],
    [
      'a loop in a static method reads the shifted source of its field',
      'const a = ["abc"]; class H { static a = a; static read() { for (const v of this.a) return v.at(0); } } '
      + 'a.unshift([7]); return H.read();',
    ],
    [
      'a private field in a subclass cannot hide the getter invoked by its parent',
      'class B { rows = [["abc"]]; get #x() { this.rows[0][0] = [7]; return 1; } sub() { void this.#x; } '
      + 'read() { return this.rows[0][0].at(0); } } class G extends B { #x = ["x"]; run() { this.sub(); } } '
      + 'const g = new G(); g.run(); return g.read();',
    ],
    [
      'a nested private getter changes the row before a sibling call',
      'class G { rows = [["abc"]]; get #x() { this.rows[0][0] = [7]; return 1; } bump() { void this.#x; } '
      + 'read() { return this.rows[0][0].at(0); } run() { this.bump(); return this.read(); } } return new G().run();',
    ],
    ...[
      ['[a]', 'a.unshift([7]);', '[0]'],
      ['holder.a', 'a.unshift([7]);', ''],
      ['a', 'w[0].unshift([7]);', ''],
      ['a', 'w[0][k] = [7];', ''],
    ].map(([init, change, step]) => [
      `the shared row in ${ init } changes through an alias: ${ change }`,
      `function run(k) { const a = ["abc"], w = [a], holder = { a };
        class H { static rows = ${ init }; static read() { return this.rows${ step }[0].at(0); } }
        ${ change } return H.read(); } return run(0);`,
    ]),
    [
      'a hoisted writer changes the row before the static reader runs',
      'const a = ["abc"]; class H { static a = a; static read() { return this.a[0].at(0); } } '
      + 'change(); return H.read(); function change() { a.unshift([7]); }',
    ],
    [
      'a dynamic call inside another static method can read a changed row',
      'class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } } '
      + 'class G { static read() { return H.a[0].at(0); } static run(k) { return this[k](); } } '
      + 'G.read(); H.mutate(); return G.run("read");',
    ],
    [
      'the outer loop assigns its row to an existing binding',
      'const a = ["abc"]; class G { rows = [[a]]; mutate() { let m; for (m of this.rows) for (const r of m) r[0] = [7]; } '
      + 'read() { return this.rows[0][0][0].at(0); } } const g = new G(); g.mutate(); return new G().read();',
    ],
    [
      'an unnamed instance shifts a row held by a second instance',
      'const a = ["abc"]; class G { row = a; read() { return this.row[0].at(0); } } new G().row.unshift([7]); return new G().read();',
    ],
    ...[
      ['#x = [this.rows[0]];', 'this.#x[0][0] = [7];'],
      ['#x = { r: this.rows[0] };', 'this.#x.r[0] = [7];'],
      ['#x = this.rows.slice();', 'this.#x[0][0] = [7];'],
      ['#x = this.rows.at(0);', 'this.#x[0] = [7];'],
      ['#x = this.pick(); pick() { return this.rows[0]; }', 'this.#x[0] = [7];'],
      ['#x = choose ? this.rows[0] : ["x"];', 'this.#x[0] = [7];'],
      ['#x = this.rows[0];', 'this.#x[0] = [7];'],
      ['set #x(v) { this.rows[0][0] = [7]; }', 'this.#x = 1;'],
      ['get #x() { this.rows[0][0] = [7]; return 1; }', 'void this.#x;'],
    ].map(([field, change]) => [
      `a nested method can change the public row through a private member: ${ field }`,
      `const choose = true; class G { rows = [["abc"]]; ${ field } inner() { ${ change } }
        run() { this.inner(); } read() { return this.rows[0][0].at(0); } }
      const g = new G(); g.run(); return g.read();`,
    ]),
    [
      'a private field can acquire a reference to a public row',
      'class G { rows = [["abc"]]; #x = ["x"]; setX(x) { this.#x = x; } run() { this.#x[0] = [7]; } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.setX(g.rows[0]); g.run(); return g.read();',
    ],
    ...[
      'class H { static a = a; static read() { return this.a[0].at(0); } }',
      'const H = { a, read() { return this.a[0].at(0); } };',
    ].flatMap(holder => [
      ['a[k] = [7];', 'return H.read();'],
      ['a.unshift([7]);', 'return H.read();'],
      ['g.rows[k][0] = [7];', 'return H.read();'],
      ['g.mutate(64);', 'const result = H.read(); a[k] = [8]; return result;'],
      ['g.mutate(64);', 'return H.read();'],
    ].map(([action, result]) => [
      `a shared row exposes writes to another holder: ${ holder } ${ action } ${ result }`,
      `function run(k) { const a = ["abc"]; ${ holder }
        class G { rows = [a, ${ '["x"], '.repeat(63) }a]; mutate(i) { this.rows[i][0] = [7]; } }
        const g = new G(); ${ action } ${ result } } return run(0);`,
    ])),
    ...['const f = G.read; return f();', 'return G[k]();', 'return G.read.call(G);', 'return [0].map(G.read)[0];'].map(call => [
      `an indirect call can read a changed static field of another class: ${ call }`,
      `function run(k) { class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } }
        class G { static read() { return H.a[0].at(0); } } G.read(); H.mutate(); ${ call } } return run("read");`,
    ]),
    ...[
      'this.rows[i][0][0] = [7];',
      'this.rows[i][i][0] = [7];',
      'for (const r of this.rows) r[0][0] = [7];',
      'for (const m of this.rows) for (const r of m) r[0] = [7];',
    ].map(change => [
      `a nested array holds the row changed in another instance: ${ change }`,
      `const a = ["abc"]; class G { rows = [[a]]; mutate(i) { ${ change } } read() { return this.rows[0][0][0].at(0); } }
      const g = new G(), other = new G(); g.mutate(0); return other.read();`,
    ]),
    [
      'an iteration reads a changed row below a literal array',
      'const a = ["abc"]; a[0] = [7]; class G { rows = [[a]]; read() { for (const m of this.rows) return m[0][0].at(0); } } '
      + 'return new G().read();',
    ],
    [
      'the selected initializer can hold a shared array',
      'const choose = true, a = ["abc"], b = ["x"]; class G { row = choose ? a : b; mutate() { this.row[0] = [7]; } '
      + 'read() { return this.row[0].at(0); } } const g = new G(), other = new G(); g.mutate(); return other.read();',
    ],
    [
      'an unnamed instance writes through its captured row',
      'const a = ["abc"]; class G { row = a; read() { return this.row[0].at(0); } } new G().row[0] = [7]; return new G().read();',
    ],
    ...['v.unshift([7]);', 'v[k] = [7];', 'v[0] = [7];'].map(change => [
      `a loop through a named list changes the row shared with a static field: ${ change }`,
      `function run(k) { const a = ["abc"], list = [a]; class H { static row = a; static read() { return this.row[0].at(0); } }
        for (const v of list) ${ change } return H.read(); } return run(0);`,
    ]),
    [
      'a loop assigning to an existing binding changes the row shared with an object',
      'const a = ["abc"], list = [a], o = { row: a, read() { return this.row[0].at(0); } }; '
      + 'let v; for (v of list) v.unshift([7]); return o.read();',
    ],
    ...[
      'function (k) { return this[k](); }',
      '(0, function (k) { return this[k](); })',
      'pick ? function (k) { return this[k](); } : () => "x"',
      'make()',
    ].map(init => [
      `a static field can call the reader again: ${ init }`,
      `const pick = true; function make() { return function (k) { return this[k](); }; }
      class H { static a = ["x"]; static patch() { this.a[0] = [7]; } }
      class G { static run = ${ init }; static read() { return H.a[0].at(0); } }
      G.read(); H.patch(); return G.run("read");`,
    ]),
    ...[64, 65].flatMap(size => [
      'class H { static rows = [a]; static read() { for (const r of this.rows) return r[0].at(0); } } return H.read();',
      'const h = { rows: [a], read() { for (const r of this.rows) return r[0].at(0); } }; return h.read();',
      'class H { static rows = [a]; } for (const r of H.rows) return r[0].at(0);',
    ].map(access => [
      `iteration after a write to one of ${ size } rows: ${ access }`,
      `const a = ["abc"]; class G { rows = [${ '["y"], '.repeat(size - 1) }a]; patch(i) { this.rows[i][0] = [7]; } }
      new G().patch(${ size - 1 }); ${ access }`,
    ])),
    ...[
      'const box = { rows: [a] }; for (const r of box.rows) r[0] = [7];',
      'const box = { rows: [a] }; for (const r of box.rows) r.unshift([7]);',
      'const list = [[a]]; for (const group of list) for (const r of group) r[0] = [7];',
      'const list = [[a]]; for (const group of list) for (const r of group) r.unshift([7]);',
      'const list = [{ row: a }]; for (const item of list) item.row[0] = [7];',
      'const list = [{ row: a }]; for (const item of list) item.row.unshift([7]);',
    ].map(store => [
      `a loop can reach the row inside a wrapper: ${ store }`,
      `const a = ["abc"]; class H { static row = a; static read() { return this.row[0].at(0); } }
      ${ store } return H.read();`,
    ]),
    ...['new G()', 'g'].map(receiver => [
      `nested loops read a changed cell through ${ receiver }`,
      `const a = ["abc"]; a[0] = [7]; class G { rows = [[a]];
        read() { for (const group of this.rows) for (const r of group) return r[0].at(0); } }
      const g = new G(); return ${ receiver }.read();`,
    ]),
    ...['this.row[0] = [7];', 'this.row.unshift([7]);', 'this.change();'].map(store => [
      `a super call writes the row shared with another instance: ${ store }`,
      `const a = ["abc"]; class B { row = a; patch() { ${ store } } change() { this.row[0] = [7]; }
        read() { return this.row[0].at(0); } }
      class G extends B { patch() {} run() { super.patch(); } }
      const g = new G(), other = new B(); g.run(); return other.read();`,
    ]),
    ...[64, 65].map(size => [
      `a nested loop writes ${ size } columns of the shared row`,
      `const a = ["abc"], list = [[a]];
      class H { static row = a; static read() { return this.row[0].at(0); } }
      for (const group of list) for (const row of group) {
        row[0] = [7]; ${ Array.from({ length: size - 1 }, (_, i) => `row[${ i + 1 }] = "x";`).join(' ') }
      }
      return H.read();`,
    ]),
    [
      'an own method does not replace the target of a super call',
      `const a = ["abc"]; class B { row = a; patch() { this.row[0] = [7]; } read() { return this.row[0].at(0); } }
      class G extends B { patch() {} run() { super.patch(); } }
      const g = new G(), other = new B(); g.patch = () => {}; g.run(); return other.read();`,
    ],
    [
      'a static method reaches a callable field through this',
      `function make() { return function (key) { return this[key](); }; }
      class H { static a = ["x"]; static patch() { this.a[0] = [7]; } }
      class G { static run = make(); static read() { return H.a[0].at(0); } static call() { return this.run("read"); } }
      G.read(); H.patch(); return G.call();`,
    ],
    [
      'a wide static list shares the row written by a loop',
      `const a = ["abc"], list = [${ '["x"],'.repeat(64) }a]; class H { static rows = list; }
      class X { static a = a; static read() { return this.a[0].at(0); } }
      for (const row of H.rows) { row[1] = "z"; row[0] = [7]; } return X.read();`,
    ],
    ...['G.dispatch("read")', 'G.use()'].map(call => [
      `an inherited method can call a static reader again: ${ call }`,
      `class H { static a = ["x"]; static patch() { this.a[0] = [7]; } }
      class B { static dispatch(key) { return this[key](); } }
      class G extends B { static read() { return H.a[0].at(0); } static use() { return this.dispatch("read"); } }
      G.read(); H.patch(); return ${ call };`,
    ]),
    ...[
      'const list = [a], rows = list;',
      'const box = { rows: [a] }, rows = box.rows;',
      'class S { static rows = [a]; } const rows = S.rows;',
      'const box = { rows: [a] }, { rows } = box;',
    ].map(init => [
      `a loop can write a row through an alias of its list: ${ init }`,
      `const a = ["abc"]; ${ init }
      class H { static row = a; static read() { return this.row[0].at(0); } }
      for (const row of rows) row[0] = [7]; return H.read();`,
    ]),
    ...[
      ['static set x(v) { out = this.read(); } static use() { this.x = 1; return out; }', '', 'G.use()'],
      ['static get x() { return this.read(); } static set x(v) {} static use() { return this.x; }', '', 'G.use()'],
      ['static x = 1; static use() { this.x = make(); }', 'G.use();', 'G.x("read")'],
      ['static take() { return () => this.read(); }', 'const f = G.take();', 'f()'],
      ['static take = () => () => this.read();', 'const f = G.take();', 'f()'],
      ['static run = () => this.read(); static take() { return this.run; }', 'const f = G.take();', 'f()'],
    ].map(([members, before, after]) => [
      `a second static read can run after the write: ${ members }`,
      `let out; function make() { return function (key) { return this[key](); }; }
      class H { static a = ["abc"]; static patch() { this.a[0] = [7]; } }
      class G { static X = Array; static read() { return H.a[0].at(0); } ${ members } }
      G.read(); ${ before } H.patch(); return ${ after };`,
    ]),
    ...['object', 'instance', 'static'].flatMap(kind => [
      ['set x(v) { this.rows[0][0] = [7]; }', 'run() { this.x = 1; }'],
      ['get x() { return 1; }', 'set x(v) { this.rows[0][0] = [7]; }', 'run() { this.x++; }'],
      ['set x(v) { this.patch(); }', 'get x() { return 1; }', 'run() { this.x = 1; }'],
      ['get x() { return this.rows[0][0].at(0); }', 'set x(v) {}', 'run() { return this.x; }'],
    ].map(parts => {
      const read = parts.at(-1).includes('return');
      const members = [...parts, 'patch() { this.rows[0][0] = [7]; }', 'read() { return this.rows[0][0].at(0); }'];
      const prefix = kind === 'static' ? 'static ' : '';
      const setup = kind === 'object' ? `const g = { rows: [["abc"]], ${ members.join(', ') } };`
        : `class G { ${ prefix }rows = [["abc"]]; ${ prefix }${ members.join(` ${ prefix }`) } } const g = ${ prefix ? 'G' : 'new G()' };`;
      return [
        `a nested ${ kind } accessor sees the changed cell: ${ parts.join(' ') }`,
        `${ setup } g.run(); ${ read ? 'g.patch(); return g.run();' : 'return g.read();' }`,
      ];
    })),
    [
      'a static method writes a row held under another name on its parent',
      'const a = ["abc"]; class B { static list = a; } '
      + 'class G extends B { static rows = a; static info() { super.list[0] = [7]; } static read() { return this.rows[0].at(0); } } '
      + 'G.info(); return G.read();',
    ],
    ...[
      ['B.defaults = a;', 'const d = super.defaults; d[0] = [7];'],
      ['B.size = a;', 'const s = super.size; s[0] = [7];'],
      ['B.defaults.a = a;', 'const d = super.defaults; d.a[0] = [7];'],
      ['const x = B.defaults; x.b = a;', 'const d = super.defaults; d.b[0] = [7];'],
      ['Object.defineProperty(B, "size", { get() { this.rows[0] = [7]; return 2; } });', 'return super.size;'],
    ].flatMap(([install, action]) => ['G.read()', 'G.rows[0].at(0)'].map(read => [
      `a parent field can change before a subclass uses it: ${ install } ${ read }`,
      `const a = ["abc"]; class B { static defaults = { a: 2 }; static size = 1; } ${ install }
      class G extends B { static rows = a; static info() { ${ action } } static read() { return this.rows[0].at(0); } }
      G.info(); return ${ read };`,
    ])),
    [
      'a static method on the middle class changes a row held on the subclass',
      'const a = ["abc"]; class B { static list = a; } class G extends B { static other = 1; static info() { super.list[0] = [7]; } } '
      + 'class C extends G { static rows = a; static read() { return this.rows[0].at(0); } } C.info(); return C.read();',
    ],
    [
      'updating a static parent accessor calls the setter even if it follows the getter',
      'class B { static get x() { return 1; } static set x(v) { this.patch(); } } '
      + 'class G extends B { static rows = [["abc"]]; static patch() { this.rows[0][0] = [7]; } '
      + 'static run() { super.x++; } static read() { return this.rows[0][0].at(0); } } G.read(); G.run(); return G.read();',
    ],
    ...['m = 1;', 'm = () => 1;'].flatMap(field => [
      `class B { ${ field } m() { return this.read(); } }`,
      `class A { m() { return this.read(); } } class B extends A { ${ field } }`,
    ].map(base => [
      `super calls the prototype method past an instance field: ${ base }`,
      `${ base }
      class G extends B {
        rows = [["abc"]];
        patch() { this.rows[0][0] = [7]; }
        read() { return this.rows[0][0].at(0); }
        run() { return super.m(); }
      }
      const g = new G(); g.read(); g.patch(); return g.run();`,
    ])),
    ...[
      'const d = super.defaults; d.a = a; d.a[0] = [7];',
      'const d = super.defaults; Object.assign(d, { a }); d.a[0] = [7];',
      'init(super.defaults);',
      'return super.defaults;',
    ].map(action => [
      `a parent object can expose the row through a subclass method: ${ action }`,
      `const a = ["abc"]; function init(d) { d.a = a; d.a[0] = [7]; }
      class B { static defaults = { a: 2 }; }
      class G extends B { static rows = a; static info() { ${ action } } static read() { return this.rows[0].at(0); } }
      ${ action.startsWith('return') ? 'const d = G.info(); d.a = a; d.a[0] = [7];' : 'G.info();' } return G.read();`,
    ]),
    [
      'a property target in an object pattern calls the setter',
      'class G { rows = [["abc"]]; get x() { return 1; } set x(v) { this.rows[0][0] = [7]; } '
      + 'run() { ({ x: this.x } = { x: 1 }); } read() { return this.rows[0][0].at(0); } } '
      + 'const g = new G(); g.read(); g.run(); return g.read();',
    ],
    [
      'a getter assigns a cell through an object pattern',
      'class G { rows = [["abc"]]; get x() { ({ v: this.rows[0][0] } = { v: [7] }); return 1; } '
      + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.x; return g.read();',
    ],
    [
      'a static method installed through an object pattern can call the reader again',
      'function make() { return function (key) { return this[key](); }; } '
      + 'class H { static a = ["abc"]; static patch() { this.a[0] = [7]; } } '
      + 'class G { static x = 1; static read() { return H.a[0].at(0); } static use() { ({ x: this.x } = { x: make() }); } } '
      + 'G.read(); G.use(); H.patch(); return G.x("read");',
    ],
    ...[
      ['const box = { rows: [a] }, { rows } = box, list = rows;', 'list'],
      ['const box = { row: a }, { row } = box, list = [row];', 'list'],
      ['const box = { list: [a] }, { list } = box; class H { static rows = list; }', 'H.rows'],
      ['const pair = [[a]], [list] = pair; class H { static rows = list; }', 'H.rows'],
      ['const box = { list: [a] }, { list } = box; const H = { rows: list };', 'H.rows'],
    ].map(([init, list]) => [
      `a destructured row or list can reach a loop through another binding: ${ init }`,
      `const a = ["abc"]; ${ init }
      class C { static row = a; static read() { return this.row[0].at(0); } }
      for (const row of ${ list }) row[0] = [7]; return C.read();`,
    ]),
    ...['super.list', 'super.list.slice()', 'super.list.concat()', 'super.list.at(0)'].map(result => [
      `a value returned from a parent array still holds the shared row: ${ result }`,
      `const a = ["abc"]; class B { static list = [a]; }
      class G extends B { static rows = a; static info() { return ${ result }; } static read() { return this.rows[0].at(0); } }
      G.info()${ result.endsWith('.at(0)') ? '' : '[0]' }[0] = [7]; return G.read();`,
    ]),
    ...[
      ['class S { static rows = [a]; } const { rows } = S;', 'r'],
      ['const outer = { box: { rows: [a] } }, { rows } = outer.box;', 'r'],
      ['const box = { rows: [(a)] }, { rows } = (box);', 'r'],
      ['const box = { rows: [a] }, other = box, { rows } = other;', 'r'],
      ['const box = { rows: [[a]] }, { rows } = box;', 'r[0]'],
    ].map(([init, row]) => [
      `a loop through a destructured field can write the shared row: ${ init }`,
      `const a = ["abc"]; ${ init }
      class H { static row = a; static read() { return this.row[0].at(0); } }
      for (const r of rows) ${ row }[0] = [7]; return H.read();`,
    ]),
    ...[
      ['const box = { rows: [{ row: a }] }, { rows } = box;', 'for (const item of rows) item.row'],
      ['const outer = { box: { rows: [a] } }, b = outer.box, { rows } = b;', 'for (const r of rows) r'],
      ['const box = { rows: [a] }, b = box, c = b, { rows } = c;', 'for (const r of rows) r'],
      ['const box = { rows: [[[a]]] }, { rows } = box;', 'for (const grid of rows) for (const list of grid) for (const r of list) r'],
      ['const box = { rows: [[(a)]] }, { rows } = box;', 'for (const pair of rows) pair[0]'],
      ['const b = { rows: [a] }, c = { rows: [] }, { rows } = a.length ? b : c;', 'for (const r of rows) r'],
      ['const outer = { b: { rows: [a] } }, { b } = outer, { rows } = b; class H { static list = rows; }', 'for (const r of H.list) r'],
    ].map(([init, target]) => [
      `a loop can change a shared row reached through a pattern: ${ init }`,
      `const a = ["abc"]; ${ init }
      class C { static row = a; static read() { return this.row[0].at(0); } }
      ${ target }[0] = [7]; return C.read();`,
    ]),
    [
      'a loop over a destructured static list changes its inline row',
      'class C { static rows = [["abc"]]; static read() { return this.rows[0][0].at(0); } } '
      + 'const { rows } = C; for (const row of rows) row[0] = [7]; return C.read();',
    ],
    ...[
      ['this.size = a;', 'return super.size;', 'B.set(); G.info()[0] = [7];'],
      ['this.size = a;', 'return super.size;', 'G.info(); B.set(); G.info()[0] = [7];'],
      ['this.defaults.a = a;', 'const d = super.defaults; return d.a;', 'G.info(); B.set(); G.info()[0] = [7];'],
      ['this.defaults = { a };', 'return super.defaults.a;', 'function run() { G.info()[0] = [7]; } B.set(); run();'],
      ['this.size = a;', 'super.size.splice(0, 1, [7]);', 'function run() { G.info(); } B.set(); run();'],
    ].map(([store, read, calls]) => [
      `a parent method can replace the data read through super: ${ store } ${ calls }`,
      `const a = ["abc"]; class B { static size = 1; static defaults = { a: 2 }; static set() { ${ store } } }
      class G extends B { static rows = a; static info() { ${ read } } static read() { return this.rows[0].at(0); } }
      ${ calls } return G.read();`,
    ]),
    ...[
      ['r of rows.slice()', 'r[0] = [7]'],
      ['r of rows.values()', 'r[0] = [7]'],
      ['[, r] of rows.entries()', 'Reflect.set(r, k, [7])'],
    ].map(([head, store]) => [
      `a destructured list shares its rows with the loop: ${ head }`,
      `const a = ["abc"], box = { rows: [a] }, { rows } = box, k = Number("0");
      class H { static row = a; static read() { return this.row[0].at(0); } }
      for (const ${ head }) ${ store }; return H.read();`,
    ]),
    [
      'a loop replaces a named field on a shared item',
      'const item = { row: ["abc"] }, box = { items: [item] }, { items } = box; '
      + 'class H { static item = item; static read() { return this.item.row[0].at(0); } } '
      + 'for (const it of items) it.row = [[7]]; return H.read();',
    ],
    [
      'a parent setter replaces the data read through super',
      'const a = ["abc"]; class B { static size = 1; static set x(v) { this.size = v; } } '
      + 'class G extends B { static rows = a; static info() { return super.size; } static read() { return this.rows[0].at(0); } } '
      + 'B.x = a; G.info()[0] = [7]; return G.read();',
    ],
    ...[
      ['r', 'values'],
      ['[, r]', 'entries'],
      ['[, r = []]', 'entries'],
      ['r', 'slice'],
    ].map(([head, method]) => [
      `a parenthesized branch keeps the row in a loop: ${ head } from ${ method }`,
      `const a = ["abc"], box = { rows: [a] }, { rows } = box;
      class H { static row = a; static read() { return this.row[0].at(0); } }
      for (const ${ head } of a.length ? (rows.${ method }()) : []) r[0] = [7]; return H.read();`,
    ]),
    ...[
      ['return super.list;', 'G.run()[0][0] = [7];'],
      ['const d = super.defaults; d.a = a; d.a[0] = [7];', 'G.run();'],
      ['return super.size;', 'B.set(); G.run()[0] = [7];'],
      ['return super.size;', 'G.run(); B.set(); G.run()[0] = [7];'],
    ].map(([body, calls]) => [
      `a delegated method exposes the parent field: ${ body } ${ calls }`,
      `const a = ["abc"]; class B { static list = [a]; static defaults = { a: 2 }; static size = 1; static set() { this.size = a; } }
      class G extends B { static rows = a; static info() { ${ body } } static run() { return this.info(); }
        static read() { return this.rows[0].at(0); } }
      ${ calls } return G.read();`,
    ]),
    ['selection after a write', 'const rows = ["abc"]; rows[0] = [7]; return rows.at(0).at(0);'],
    ['selection in a field', 'const box = { rows: [["abc"]] }; box.rows.at(0)[0] = [7]; return box.rows[0][0].at(0);'],
    ['assigned array', 'const c = [["abc"]]; let row; ([row] = c); c[0][0] = [7]; return row[0].at(0);'],
    [
      'assigned field in a closure',
      'const c = { row: ["abc"] }; let row; ({ row } = c); c.row[0] = [7]; return (() => row[0].at(0))();',
    ],
    [
      'assignment to a nested pattern',
      'let v; const row = [["wrong"], 0]; const c = { row }; row[0] = "7"; ({ row: [v] } = c); return +v.at(0);',
    ],
    [
      'iterator result default',
      'const rows = [["abc"]]; const { value = [] } = rows.values().next(); value[0] = [7]; return rows[0][0].at(0);',
    ],
    [
      'getter in the index',
      'class G { a = ["abc"]; get i() { this.a[0] = [7]; return 0; } read() { return this.a.at(this.i).at(0); } } '
      + 'return new G().read();',
    ],
    ...['var row = this.rows[0];', 'let row; { row = this.rows[0]; }', 'let row = []; if (this.rows) row = this.rows[0];'].map(bind => [
      `row binding in a method ${ bind }`,
      `class G { rows = [["abc"]]; read() { ${ bind } row[0] = [7]; return this.rows[0][0].at(0); } } return new G().read();`,
    ]),
    ['write through at', 'const rows = [["abc"]]; rows.at(0)[0] = [7]; return rows[0][0].at(0);'],
    ['copy after replacement', 'const rows = ["abc"]; rows[0] = [7]; const [v] = rows.slice(); return v.at(0);'],
    ['filtered copy', 'const rows = ["abc"]; rows[0] = [7]; const [v] = rows.filter(Boolean); return v.at(0);'],
    ['saved iterator', 'const rows = ["abc"]; const it = rows.values(); rows[0] = [7]; for (const v of it) return v.at(0);'],
    ['iterator result', 'const rows = [["abc"]]; const { value } = rows.values().next(); value[0] = [7]; return rows[0][0].at(0);'],
    [
      'parenthesized iterator',
      'const rows = [["abc"]]; const box = { it: (rows.values()) }; '
      + '[...box.it][0][0] = [7]; for (const [v] of rows) return v.at(0);',
    ],
    [
      'external field write',
      'class Grid { rows = [["abc"]]; first() { for (const [v] of this.rows) return v.at(0); } } '
      + 'const grid = new Grid(); grid.rows[0][0] = [7]; return grid.first();',
    ],
    ...[
      'const row = this.rows[0], b = {}; b.row = row; eval("b.row[0] = [7]"); Object.keys(b);',
      'const row = this.rows[0], b = {}; b.row = row; Object.keys(b).map(k => b[k])[0][0] = [7];',
      'const row = this.rows[0], b = {}; b.row = row; Object.keys(b); const r = b.row || []; r.splice(0, 1, [7]);',
      'const row = this.rows[0], b = {}; b.row = row; Object.freeze(b).row[0] = [7];',
      'const row = this.rows[0], b = {}; b.row = row; Object.values(b)[0][0] = [7];',
      'const row = this.rows[0], b = {}; b.row = row; Object.setPrototypeOf({}, b).row[0] = [7];',
      'const row = this.rows[0], b = {}; b.row = row; JSON.stringify(b, (k, v) => { if (k === "row") v[0] = [7]; return v; });',
      'const row = this.rows[0], b = {}; function set(p) { p.row = row; } b.row = row; b.row = ["x"]; set(b); b.row[0] = [7];',
      'const row = this.rows[0], b = {}, h = { set(p) { p.row = row; } }; b.row = row; b.row = ["x"]; h.set(b); b.row[0] = [7];',
      'const row = this.rows[0], b = {}, w = { b }; b.row = row; b.row = ["x"]; w.b.row = row; b.row[0] = [7];',
      'const row = this.rows[0], b = { row }, w = [b]; b.row = ["x"]; w[0].row = row; b.row[0] = [7];',
      'const row = this.rows[0], b = { "0": row }, w = { b }; b[0] = ["x"]; w.b[0] = row; b[0][0] = [7];',
      'const row = this.rows[0], b = {}; b.row = row; const a = b.row; b.row = ["x"]; a[0] = [7];',
      'const row = this.rows[0]; let b = {}; const a = b; b.row = row; b = {}; b.row = ["x"]; a.row[0] = [7];',
      'const row = this.rows[0], b = {}; b.row = row; const a = [b.row]; b.row = ["x"]; a[0][0] = [7];',
      'const row = this.rows[0], b = {}; b.row = row; b.row = b.row || []; b.row[0] = [7];',
      'const list = this.rows, b = {}; b.list = list; b.list = b.list.filter(Boolean); b.list[0][0] = [7];',
      'const list = this.rows, b = {}; b.list = list; b.list = [...b.list]; b.list[0][0] = [7];',
      'const row = this.rows[0], b = { inner: row }, list = [b.inner]; b.inner = ["cd"]; b.inner[0] = "ok"; list[0][0] = [7];',
      'const row = this.rows[0], box = {}; function set() { box.row[0] = [7]; } box.row = row; set();',
      'const row = this.rows[0], box = { 0: row }; box[0][0] = [7];',
      'const row = this.rows[0], box = { [(0)]: row }; box[0][0] = [7];',
      'const list = this.rows, box = [0, ...list]; box[1][0] = [7];',
      'const row = this.rows[0], prev = [0], list = [...prev, row]; list[1][0] = [7];',
    ].map(write => [
      `a local wrapper passes a shared row through ${ write }`,
      `class G { rows = [["abc"]]; run() { ${ write } return this.rows[0][0].at(0); } } return new G().run();`,
    ]),
    [
      'a local wrapper passes a shared row restored through a dynamic key',
      'class G { rows = [["abc"]]; run(k) { const row = this.rows[0], b = {}; b.row = row; b.row = ["x"]; '
      + 'b[k] = row; b.row[0] = [7]; return this.rows[0][0].at(0); } } return new G().run("row");',
    ],
    [
      'a local wrapper passes a shared row before a replacement',
      'class G { rows = [["abc"]]; run(set, i) { const row = this.rows[0], box = { row }; set(box.row); '
      + 'box.row = ["x"]; box.row[i] = [7]; return this.rows[0][0].at(0); } } return new G().run(r => { r[0] = [7]; }, 0);',
    ],
    [
      'a shared row survives reading a parenthesized argument after a write to its source',
      'const rows = [["ab"], ["cd"]]; function id(v) { return v; } const c = rows.slice(); const x = id((c)); '
      + 'c[0][0] = [7]; return x[0][0].at(0);',
    ],
    [
      'a property installed before passing a wrapper to another function',
      'class G { rows = [["abc"]]; run(set) { const row = this.rows[0], box = {}; box.row = row; set(box); '
      + 'return this.rows[0][0].at(0); } } return new G().run(box => { box.row[0] = [7]; });',
    ],
    ...[
      'function id(value) { return value; } const c = rows.slice(); const x = id((c));',
      'const x = new Store((rows.slice())).a;',
      'const c = rows.slice(); const x = new Store((c)).read();',
      'class H { constructor(a) { this.a = (a); } } const x = new H(rows.slice()).a;',
      'const x = new Store(rows.slice()).a;',
      'const x = new Store(rows.slice()).read();',
      'const t = new Store(rows.slice()); const x = t.read();',
      'const c = rows.slice(); const x = new Store(c).read();',
      'const c = rows.slice(); const t = new Store(c); const x = t.read();',
      'class Holder { a = rows.slice(); } const x = new Holder().a;',
      'const { r: x } = { r: rows.slice() };',
      'function id(value) { return value; } const x = id(rows.slice());',
      'const x = rows.concat();',
    ].map(copy => [
      `a shared row survives ${ copy }`,
      'const rows = [["abc"]]; class Store { constructor(a) { this.a = a; } read() { return this.a; } } '
      + `${ copy } x[0][0] = [7]; return rows[0][0].at(0);`,
    ]),
    ['writing through a temporary copy', 'const rows = [["abc"]]; rows.slice()[0][0] = [7]; return rows[0][0].at(0);'],
    [
      'two paths to a shared holder differ at a callback write',
      'const x = { rows: ["abc"] }, box = { p: { "q,r": x }, "r,p": { q: x } }; box.p["q,r"].rows[0].at(0); '
      + 'box["r,p"].q.rows.forEach((v, i, a) => { a[0] = [7]; }); return box["r,p"].q.rows[0].at(0);',
    ],
    [
      'assigned list',
      'const box = { items: ["abc"] }; let items; ({ items } = box); const get = () => box.items; '
      + 'get()[0] = [7]; const [v] = items; return v.at(0);',
    ],
  ].flatMap(([name, body]) => ['usage-pure', 'usage-global'].map(method => [
    `row capture: ${ name } in ${ method }`,
    body,
    'read()',
    7,
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
    method,
  ])),
  ...[
    ['{ rows: ["abc"] }', 'box.rows'],
    ['{ inner: { rows: ["abc"] } }', 'box.inner.rows'],
    ['[["abc"]]', 'box[0]'],
  ].flatMap(([init, access]) => ['usage-pure', 'usage-global'].map(method => [
    `a callback changes an alias between two reads of ${ access } in ${ method }`,
    `const box = ${ init }, rows = ${ access }; const a = ${ access }[0].at(0); `
    + `rows.forEach((v, i, arr) => { arr[0] = [7]; }); return [a, ${ access }[0].at(0)];`,
    'read()',
    ['a', 7],
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
    method,
  ])),
  ...['usage-pure', 'usage-global'].map(method => [
    'a local wrapper passes a replacement only to the new row',
    'class G { rows = [["abc"]]; run() { const row = this.rows[0], box = {}; box.row = row; box.row = ["x"]; '
    + 'box.row[0] = [7]; return [this.rows[0][0].at(0), box.row[0].at(0)]; } } return new G().run();',
    'read()',
    ['a', 7],
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
    method,
  ]),
  ...['usage-pure', 'usage-global'].map(method => [
    'a local wrapper passes a shared row unless the selected alias replaces it',
    'class G { rows = [["abc"]]; run() { const row = this.rows[0], b = {}, spare = {}, a = flag ? b : spare; '
      + 'b.row = row; a.row = ["x"]; b.row[0] = [7]; return this.rows[0][0].at(0); } } return new G().run();',
    '[read(false), read(true)]',
    [7, 'a'],
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
    method,
  ]),
  [
    'a conditional constructor after the holder selects an unmodified native',
    'const box = { Type: flag ? Array : user }; if (after) box.Type = after; const C = box.Type; return C.from("xy");',
    '[read(true), read(false, { from: () => 42 }), read(true, null, { from: () => 55 })]',
    [['x', 'y'], 42, 55],
    '',
    [],
    'delete Array.from;',
  ],
  ...[0, 65].map(count => [
    `a static changed through a call after ${ count } stores`,
    'const F = { from: () => 42 }, box = { Type: F }; '
    + `${ 'box.Type = F; '.repeat(count) }box.Type = Array; user(box.Type); return box.Type.from("ab");`,
    'read(true, C => { C.from = () => 5; })',
    5,
    '',
    [],
    'delete Array.from;',
  ]),
  [
    'a custom slice does not replace the original constructor',
    'const obj = { 0: [Array], slice() { return [[{}]]; } }; obj.slice()[0][0] = { from: () => 42 }; return obj[0][0].from("ab");',
    'read()',
    ['a', 'b'],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a custom slice leaves a held Array intact',
    'const rows = [[Array]]; rows.slice = () => [[{}]]; rows.slice()[0][0] = { from: () => 42 }; return rows[0][0].from("ab");',
    'read()',
    ['a', 'b'],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a custom slice does not install a constructor in the original array',
    'const rows = [[{ from: () => 42 }]]; rows.slice = () => [[{}]]; rows.slice()[0][0] = Array; return rows[0][0].from("ab");',
    'read()',
    42,
  ],
  ...[63, 64, 65].map(count => [
    `a direct constructor replacement after ${ count } writes`,
    'const F = { from: () => 42 }, box = { Type: F }; '
    + `${ 'box.Type = F; '.repeat(count) }box.Type = Array; return box.Type.from("ab");`,
    'read()',
    ['a', 'b'],
    '',
    [],
    'delete Array.from;',
  ]),
  ...[0, 65].map(count => [
    `a conditional constructor after ${ count } writes to a nested field`,
    'const F = { from: () => 42 }, box = { inner: { Type: F } }; '
    + `${ 'box.inner.Type = F; '.repeat(count) }if (flag) box.inner.Type = Array; const C = box.inner.Type; return C.from("ab");`,
    '[read(false), read(true)]',
    [42, ['a', 'b']],
    '',
    [],
    'delete Array.from;',
  ]),
  ...[0, 1, 63, 64, 65].flatMap(count => [
    'return box.Type.from("ab");',
    'const C = box.Type; return C.from("ab");',
    'const { Type: C } = box; return C.from("ab");',
  ].map(read => [
    `a conditional constructor after ${ count } writes: ${ read }`,
    'const F = { from: () => 42 }, box = { Type: F }; '
    + `${ 'box.Type = F; '.repeat(count) }if (flag) box.Type = Array; ${ read }`,
    '[read(false), read(true)]',
    [42, ['a', 'b']],
    '',
    [],
    'delete Array.from;',
  ])),
  [
    'a promise can deliver shared rows to the caller',
    'class G { rows = [["abc"]]; async run() { const copy = await Promise.resolve(this.rows); '
    + 'copy[0][0] = [7]; return this.rows[0][0].at(0); } } return new G().run();',
    'await read()',
    7,
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
  ],
  [
    'a nested assignment keeps both static methods',
    'let hits = 0, v, from; ({ a: { of: { ["at"]: v = 17 } = (hits++, {}), from } } = { a: Array }); '
    + 'return [hits, v, from("x")];',
    'read()',
    [0, 17, ['x']],
    '',
    [],
    'delete Array.of; delete Array.from;',
  ],
  [
    'two leaves of a static method keep its outer default dead',
    'let hits = 0, v, w; ({ a: { of: { ["at"]: v = 17, ["includes"]: w = 18 } = (hits++, {}) } } = { a: Array }); '
    + 'return [hits, v, w];',
    'read()',
    [0, 17, 18],
    '',
    [],
    'delete Array.of;',
  ],
  ...[
    'const row = [a, b].find(Boolean); row[0] = fake;',
    'const row = [a, b].find(Boolean); row.unshift(fake);',
    '([a, b].find(Boolean).unshift)(fake);',
    '[a, b].find(Boolean).unshift(fake);',
    '[a, b].at(0)[0] = fake;',
  ].map(write => [
    `a selected list keeps its other constructor after ${ write }`,
    `const a = [Array], b = [Array], fake = { from: () => 42 }; ${ write } return [a[0].from([8]), b[0].from([8])];`,
    'read()',
    [42, [8]],
    '',
    [],
    'delete Array.from;',
  ]),
  [
    'writing the selected column keeps the other array intact',
    'const a = [Array], b = [Array]; const row = [a, b].find((_, i) => i === flag); '
    + 'row[user] = { from: () => 42 }; return [a[0].from([8]), b[0].from([8])];',
    '[read(0, 0), read(1, 0)]',
    [[42, [8]], [[8], 42]],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a shared row may keep the original constructor',
    'const items = [[Array]]; if (flag) items.slice()[0].unshift({ from: () => 42 }); return items[0][0].from([8]);',
    '[read(true), read(false)]',
    [42, [8]],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'the length property of a copied object can expose the original constructor slot',
    'class C { static rows = [["abc"], [{ length: { Type: Array } }]]; '
    + 'static change(set) { const copy = [...this.rows[1]]; set(copy[0].length); } } '
    + 'C.change(x => { x.Type = { from: () => 42 }; }); return C.rows[1][0].length.Type.from("ab");',
    'read()',
    42,
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a shared constructor remains possible after many writes to the same row',
    `const row = [Array], box = [${ 'row,'.repeat(65) }];
    ${ Array.from({ length: 65 }, (_, i) => `box[${ i }][0] = Array;`).join(' ') }
    if (flag) row[0] = { from: () => 42 };
    return box[0][0].from("ab");`,
    '[read(true), read(false)]',
    [42, ['a', 'b']],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a callback sees the array held by a reassigned wrapper',
    'const rows = [Array]; let box = { list: [Array] }; if (flag) box = { list: rows }; '
    + 'box.list.forEach((v, i, arr) => { arr[i] = { from: () => 42 }; }); return rows[0].from("ab");',
    '[read(true), read(false)]',
    [42, ['a', 'b']],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a callback can write through the array held by a selected slot',
    'const rows = [Array]; const box = { a: flag ? rows : [Array] }; '
    + 'box.a.forEach((v, i, arr) => { arr[i] = { from: () => 42 }; }); return rows[0].from("ab");',
    '[read(true), read(false)]',
    [42, ['a', 'b']],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a callback can replace a constructor through its array parameter',
    'const rows = [Array]; const a = flag ? rows : [Array]; a.forEach((v, i, arr) => { arr[i] = { from: () => 42 }; }); '
    + 'return rows[0].from("ab");',
    '[read(true), read(false)]',
    [42, ['a', 'b']],
    '',
    [],
    'delete Array.from;',
  ],
  ...[
    'a.forEach(r => set(r));',
    'const wrap = [a]; wrap[0].forEach(r => set(r));',
    'const box = { list: a }; const ref = box; ref.list.forEach(r => set(r));',
    'const inner = { a: flag ? rows : [[Array]] }; const outer = { inner }; outer.inner.a.forEach(r => set(r));',
    'function Boolean(r) { r[0] = fake; } a.filter(Boolean);',
    'const box = { list: a }; box.list.forEach(r => set(r));',
    'const box = { list: a }; const c = box.list; c.forEach(r => set(r));',
    'const box = { list: flag ? rows : [[Array]] }; box.list.forEach(r => set(r));',
    'const c = a; c.forEach(r => set(r));',
    'a.forEach(async r => { r[0] = fake; });',
    'a.at(0)[0] = fake;',
    'const r = a.find(Boolean); r[0] = fake;',
    'const r = a.values().next().value; r[0] = fake;',
  ].map(write => [
    `a row may come from a fresh array before ${ write }`,
    'const rows = [[Array]], fake = { from: () => 42 }; const a = flag ? rows : [[Array]]; '
    + `function set(r) { r[0] = fake; } ${ write } return rows[0][0].from("ab");`,
    '[read(true), read(false)]',
    [42, ['a', 'b']],
    '',
    [],
    'delete Array.from;',
  ]),
  [
    'a mutator may run on a fresh alternative',
    'const rows = [Array]; const target = flag ? rows : [Array]; target.unshift({ from: () => 42 }); return rows[0].from("ab");',
    '[read(true), read(false)]',
    [42, ['a', 'b']],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a write through a parameter cannot reach the local matrix',
    'const matrix = [[Array]]; user()[0] = 1; return matrix[0][0].from("ab");',
    'read(true, () => ({}))',
    ['a', 'b'],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a group selected through a computed literal keeps its static',
    'let g = { Object: {}, Map: {} }; try { if (flag) g = globalThis; } catch {} let values, group; '
    + '({ Object: { values }, ["Map"]: { groupBy: group } } = g); return [typeof values, typeof group];',
    'read(true)',
    ['function', 'function'],
    '',
    [],
    'delete Object.values; delete Map.groupBy;',
  ],
  [
    'an unresolved alternative cannot establish a definite store',
    'const a = { C: Array }; [a, globalThis].find(item => item === a)[flag] = { from: () => 42 }; return a.C.from([8]);',
    '[read("C"), read("other")]',
    [42, [8]],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a selected receiver retains the other constructor',
    'const a = { C: Array, id: 1 }, b = { C: Array, id: 2 }; '
    + 'function change(key) { [a, b].find(x => x.id === flag)[key] = { from: () => 42 }; } '
    + 'change("C"); return [a.C.from([8]), b.C.from([8])];',
    '[read(1), read(2)]',
    [[42, [8]], [[8], 42]],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a sibling assignment retains the static and the order of both defaults',
    'let v, b; ({ a: { of: { ["at"]: v = (effects.push("leaf"), 17) } = (effects.push("hop"), {}) }, '
    + 'b = (effects.push("other"), 4) } = { a: Array }); return [v, b];',
    'read()',
    [17, 4],
    '',
    ['leaf', 'other'],
    'delete Array.of;',
  ],
  [
    'the surviving initializer runs before the extracted leaf default',
    'const { a: { of: { ["at"]: v = (effects.push("leaf"), 17) } = (effects.push("hop"), {}) } } '
    + '= { a: Array, b: effects.push("right") }; return v;',
    'read()',
    17,
    '',
    ['right', 'leaf'],
    'delete Array.of;',
  ],
  [
    'an assigned static method does not trigger the outer default',
    'let hits = 0, v; ({ a: { of: { ["at"]: v = 17 } = (hits++, {}) } } = { a: Array }); return [v, hits];',
    'read()',
    [17, 0],
    '',
    [],
    'delete Array.of;',
  ],
  [
    'the name of a static method in a for initializer under an outer default',
    'for (const { a: { b: { of: { name } } } = { b: { of: {} } } } = { a: { b: Array } }; ;) return name;',
    'read()',
    'of',
    '',
    [],
    'delete Array.of;',
  ],
  [
    'the static method keeps a nonempty outer default inactive',
    'let hits = 0; const { a: { of: { name } } = (hits++, { of: { name: "other" } }) } = { a: Array }; '
    + 'return [name, hits];',
    'read()',
    ['of', 0],
    '',
    [],
    'delete Array.of;',
  ],
  [
    'a for initializer keeps the sibling and skips the default on the static method',
    'let hits = 0; for (const { a: { of: { ["at"]: v = 17 } = (hits++, {}) }, b } = { a: Array, b: 2 }; ;) '
    + 'return [v, hits, b];',
    'read()',
    [17, 0, 2],
    '',
    [],
    'delete Array.of;',
  ],
  [
    'a computed method in a for initializer keeps the sequence effect',
    'let s = 0, hits = 0; for (const { a: { ["of"]: { name } } = (hits++, {}) } = (s++, { a: Array }); ;) '
    + 'return [name, hits, s];',
    'read()',
    ['of', 0, 1],
    '',
    [],
    'delete Array.of;',
  ],
  [
    'the function name comes from the supplied static method',
    'const { a: { of: { name } } } = { a: Array }; return name;',
    'read()',
    'of',
    '',
    [],
    'delete Array.of;',
  ],
  [
    'the method name keeps both defaults inactive beside a sibling',
    'let hits = 0; const { a: { of: { ["name"]: v = (hits++, 17) } = (hits++, {}) }, b } = { a: Array, b: 2 }; '
    + 'return [v, hits, b];',
    'read()',
    ['of', 0, 2],
    '',
    [],
    'delete Array.of;',
  ],
  [
    'the computed name is read from the static method before taking its default',
    'const { a: { of: { ["name"]: v = 17 } = {} } } = { a: Array }; return v;',
    'read()',
    'of',
    '',
    [],
    'delete Array.of;',
  ],
  [
    'a missing static method does not trigger the outer default',
    'let hits = 0; const { a: { of: { ["at"]: method = 17 } = (hits++, {}) } } = { a: Array }; return [method, hits];',
    'read()',
    [17, 0],
    '',
    [],
    'delete Array.of;',
  ],
  [
    'a default before the conditional static preserves the receiver',
    'let g = { Object: { values: [] } }; try { if (flag) g = globalThis; } catch {} '
    + 'const { Object: { extra = 1, values } } = g; return [extra, typeof values];',
    '[read(false), read(true)]',
    [[1, 'object'], [1, 'function']],
    '',
    [],
    'delete Object.values;',
  ],
  [
    'a local function can change an element of a wrapper it receives',
    'const store = [{ Type: Array }]; function change(list) { if (flag) list[0].Type = { from: () => 42 }; } '
    + 'change(store); return store[0].Type.from("ab");',
    '[read(false), read(true)]',
    [['a', 'b'], 42],
    '',
    [],
    'delete Array.from;',
  ],
  [
    'an assigned list observes a replacement through its source',
    'const config = { tools: [Array] }; let tools; ({ tools } = config); const get = () => config.tools; '
    + 'if (flag) get()[0] = { from: () => 42 }; const { from } = tools[0]; return [tools[0].from("ab"), from("ab")];',
    '[read(false), read(true)]',
    [[['a', 'b'], ['a', 'b']], [42, 42]],
    '',
    [],
    'delete Array.from;',
  ],
  ...[
    ['declaration', 'const { rows: [{ at: method }, tail] } = box;'],
    ['assignment', 'let method, tail; ({ rows: [{ at: method }, tail] } = box);'],
  ].map(([label, capture]) => [
    `appending before or after a nested ${ label } keeps the iterator`,
    'const box = { rows: [[7], 0] }; if (flag) box.rows.push(1); '
    + `${ capture } if (!flag) box.rows.push(1); return [method.call([7], 0), tail];`,
    '[read(true), read(false)]',
    [[7, 0], [7, 0]],
    '',
    [],
    'delete Array.prototype.at;',
  ]),
  ...[
    ['write through a pattern', 'if (flag) plugins[0].Type = Fake;'],
    ['write through a helper', 'function patch(list) { if (flag) list[0].Type = Fake; } patch(plugins);'],
    ['write through a callback', 'plugins.forEach(item => { if (flag) item.Type = Fake; });'],
    ['write through a named callback', 'function patch(item) { item.Type = Fake; } if (flag) plugins.forEach(patch);'],
    ['write through a returned list', 'function pick() { return config.plugins; } if (flag) pick()[0] = { Type: Fake };'],
    ['write through a shared list', 'const second = { plugins }; const get = () => second.plugins; if (flag) get()[0] = { Type: Fake };'],
  ].map(([label, change]) => [
    label,
    'const config = { plugins: [{ Type: Array }] }; const { plugins } = config; const Fake = { from: () => 42 }; '
    + `${ change } const T = config.plugins[0].Type; const { from } = plugins[0].Type; return [T.from("ab"), from("ab")];`,
    '[read(false), read(true)]',
    [[['a', 'b'], ['a', 'b']], [42, 42]],
    '',
    [],
    'delete Array.from;',
  ]),
  [
    'a returned array in another container cannot replace this constructor',
    'const config = { plugins: [{ Type: Array }] }; const second = { plugins: [] }; const get = () => second.plugins; '
    + 'get()[0] = { Type: {} }; const T = config.plugins[0].Type; return T.from("ab");',
    'read()',
    ['a', 'b'],
    '',
    [],
    'delete Array.from;',
  ],
  ...[
    ['class', 'patch(this)', 'Type'],
    ['object field', 'patch(this.inner)', 'inner.Type'],
    ['loop', 'for (const row of this.rows) row.Type = Fake', 'rows[0].Type'],
    ['pattern', 'const { inner } = this; inner.Type = Fake', 'inner.Type'],
    ['inherited loop', 'for (const row of this.rows) row.Type = Fake', 'rows[0].Type', 'class Child extends C {}', 'Child'],
    ['class alias', 'patch(this.inner)', 'inner.Type', 'const Alias = C;', 'Alias'],
  ].map(([label, body, path, setup = '', target = 'C']) => [
    `static method changes the ${ label }`,
    'const Fake = { from: () => 42 }; function patch(value) { value.Type = Fake; } '
    + 'class C { static Type = Array; static inner = { Type: Array }; static rows = [{ Type: Array }]; '
    + `static change() { ${ body } } } ${ setup } if (flag) ${ target }.change(); return C.${ path }.from("ab");`,
    '[read(false), read(true)]',
    [['a', 'b'], 42],
    '',
    [],
    'delete Array.from;',
  ]),
  [
    'two constructors from a conditional realm',
    'let root, values, group; try { root = flag ? globalThis : user; } catch {} '
    + '({ Object: { values }, Map: { groupBy: group } } = root); return [values({ x: 7 }), group([1], String).get("1")];',
    '[read(true), read(false, { Object: { values: () => 99 }, Map: { groupBy: () => ({ get: () => 8 }) } })]',
    [[[7], [1]], [99, 8]],
    '',
    [],
    'delete Object.values; delete Map.groupBy;',
  ],
  [
    'guarded method with a nested receiver',
    'let root = { Object: { values: [10, 20] } }; try { if (flag) root = globalThis; } catch {} '
    + 'const { Object: { values: { at } } } = root; return flag ? typeof at : at.call([10, 20], -1);',
    '[read(true), read(false)]',
    ['undefined', 20],
    '',
    [],
    'delete Object.values; delete Array.prototype.at;',
  ],
  [
    'guarded method beside a default',
    'let root = { Object: [10, 20] }; try { if (flag) root = globalThis; } catch {} '
    + 'const { Object: { values, extra = 1 } } = root; return [flag ? typeof values : values.call([10]).next().value, extra];',
    '[read(true), read(false)]',
    [['function', 1], [10, 1]],
    '',
    [],
    'delete Object.values; delete Array.prototype.values;',
  ],
  [
    'guard before a computed assignment target',
    'let root; try { root = flag ? globalThis : user; } catch {} const out = {}; '
    + 'try { ({ Array: { from: out[(effects.push(1), "v")] } } = root); return out.v([7]); } catch (e) { return e.name; }',
    '[read(true), read(false, null)]',
    [[7], 'TypeError'],
    '',
    [1],
    'delete Array.from;',
  ],
  [
    'flat conditional constructor',
    'let root; try { root = flag ? globalThis : user; } catch {} const out = {}, key = "read"; '
    + '({ values: out[key] } = root.Object); return out.read({ x: 7 });',
    '[read(true), read(false, { Object: { values: () => 99 } })]',
    [[7], 99],
    '',
    [],
    'delete Object.values;',
  ],
  ...['return super.x;', 'super.x = 1;', 'patch(this); return super.list;', 'this.helper();'].map(action => [
    `a parent call can replace the subclass constructor: ${ action }`,
    `function patch(t) { t.C = { from: () => 99 }; }
    class B { static get x() { patch(this); return 1; } static set x(v) { patch(this); } static list = ["x"]; static patch() { patch(this); } }
    class G extends B { static C = Array; static helper() { super.patch(); } static info() { ${ action } } }
    G.info(); const { from } = G.C; return [G.C.from([7]), from([7])];`,
    'read()',
    [99, 99],
    '',
    [],
    'delete Array.from;',
  ]),
  ...[
    ['const x = it; x.C = { from: () => 99 };', 99],
    ['it.C = null;', 'undefined'],
    ['it.C = false;', 'undefined'],
    ['const x = it; x.C = 0;', 'undefined'],
  ].map(([store, expected]) => [
    `a loop can replace the constructor on a shared item: ${ store }`,
    `const item = { C: Array }, box = { items: [item] }, { items } = box;
    for (const it of items) { ${ store } } return item.C?.from?.([7]) ?? "undefined";`,
    'read()',
    expected,
    '',
    [],
    'delete Array.from;',
  ]),
  [
    'a primitive store replaces the constructor on an inline item',
    'const box = { items: [{ C: Array }] }, { items } = box; '
    + 'for (const it of items) it.C = null; return box.items[0].C?.from?.([7]) ?? "undefined";',
    'read()',
    'undefined',
    '',
    [],
    'delete Array.from;',
  ],
  [
    'a helper in the loop can reset a constructor',
    'const item = { C: Array }, box = { items: [item] }, { items } = box; function reset(x) { x.C = null; } '
    + 'for (const it of items) reset(it); return item.C?.from?.([7]) ?? "undefined";',
    'read()',
    'undefined',
    '',
    [],
    'delete Array.from;',
  ],
  ...['(flag ? owner : {}).from = fn;', 'Object.assign(flag ? owner : {}, { from: fn });'].map(write => [
    `possible parameter store ${ write }`,
    `function put(owner, fn) { ${ write } } put(Array, () => 99); return Array.from([7]);`,
    '[read(false), read(true)]',
    [[7], 99],
    '',
    [],
    'delete Array.from;',
  ]),
  ...['usage-pure', 'usage-global'].flatMap(mode => [
    [
      `changed cell before loop in ${ mode }`,
      'const rows = [["abc"]]; rows[0][0] = [7]; for (const [v] of rows) return v.at(0);',
      'read()',
      7,
      '',
      [],
      'delete Array.prototype.at; delete String.prototype.at;',
      mode,
    ],
    [
      `write in a nested loop in ${ mode }`,
      'const rows = [["abc"], ["def"]], out = []; for (const [v] of rows) { out.push(v.at(0)); '
      + 'for (const row of rows) row[0] = [7]; } return out;',
      'read()',
      ['a', 7],
      '',
      [],
      'delete Array.prototype.at; delete String.prototype.at;',
      mode,
    ],
    [
      `object property changed before iteration in ${ mode }`,
      'const rows = [{ item: "abc" }]; rows[0].item = [7]; for (const { item } of rows) return item.at(0);',
      'read()',
      7,
      '',
      [],
      'delete Array.prototype.at; delete String.prototype.at;',
      mode,
    ],
  ]),
  [
    'an ignored identity result does not change iteration',
    'const keep = value => value, box = { rows: [[7], 0] }; keep(box.rows); '
    + 'const { rows: [{ at }, tail] } = box; return [at.call([7], 0), tail];',
    'read()',
    [7, 0],
    '',
    [],
    'delete Array.prototype.at;',
  ],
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
  ...['', Array.from({ length: 65 }, (_, i) => `c[${ i + 1 }] = ${ i };`).join(' ')].map((later, index) => [
    `a wrapper sees a constructor through an overflowing copy${ index ? ' with its own writes' : '' }`,
    `const box = [String]; box[0] = Map;
    ${ Array.from({ length: 64 }, (_, i) => `box[${ i + 1 }] = ${ i };`).join(' ') }
    const c = box.slice(); ${ later } const wrap = { c }; const { c: [x] } = wrap; return x.groupBy([7], String).get("7");`,
    'read()',
    [7],
    '',
    [],
    'delete Map.groupBy;',
    'usage-global',
  ]),
  ...['array', 'object'].map(kind => [
    `a later store on the first ${ kind } copy cannot hide a constructor in the next copy`,
    `const src = ${ kind === 'array' ? '[String]' : '{ 0: String }' };
    function run(k) {
      const box = ${ kind === 'array' ? 'src.slice()' : '{ ...src }' };
      ${ Array.from({ length: 65 }, (_, i) => `box[${ i + 1 }] = ${ i };`).join(' ') }
      const c1 = ${ kind === 'array' ? 'box.slice()' : '{ ...box }' };
      const c2 = ${ kind === 'array' ? 'c1.slice()' : '{ ...c1 }' };
      ${ kind === 'array' ? 'const [x] = c2;' : 'const x = c2[0];' }
      if (flag) c1[k] = false;
      return x.groupBy([7], String).get("7");
    } const w = [src]; w[0][0] = Map; return run(0);`,
    'read(false)',
    [7],
    '',
    [],
    'delete Map.groupBy;',
    'usage-global',
  ]),
  ...[
    Array.from({ length: 65 }, (_, i) => `box[${ i + 1 }] = ${ i };`).join(' '),
    'if (flag) box[0] = 1; '.repeat(65),
  ].map((writes, i) => [
    `a late constructor reaches a copy after many writes to ${ i ? 'one slot' : 'different slots' }`,
    `const src = [String]; function run() { const box = src.slice(); ${ writes }
      const copy = box.slice(); const [x] = copy; return x.groupBy([7], String).get("7");
    } const w = [src]; w[0][0] = Map; return run();`,
    'read(false)',
    [7],
    '',
    [],
    'delete Map.groupBy;',
    'usage-global',
  ]),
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
    'catch key resolves outside the body const before lowering',
    'const key = "at"; try { throw [3]; } catch ({ [key]: read }) { const key = "caught"; return [key, read.call([7], 0)]; }',
    'read()',
    ['caught', 7],
    '',
    [],
    'delete Array.prototype.at;',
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
    [
      'a helper receives the row selected by at',
      'const rows = [["abc"]]; function change(row) { row[0] = [7]; } const picked = rows.at(-1); change(picked); '
      + 'for (const [value] of rows) return value.at(0);',
    ],
    [
      'the second row is first in the copy returned by a method',
      'const rows = [["abc"], ["def"]]; const box = { rows, take() { return this.rows.slice(1); } }; '
      + 'rows[1] = [[7]]; const [row] = box.take(); return row[0].at(0);',
    ],
    [
      'a nested method updates the field before the reader runs',
      'class Table { rows = ["abc"]; write() { this.rows[0] = [7]; } update() { this.write(); } '
      + 'read() { return this.rows[0].at(0); } run() { this.update(); return this.read(); } } return new Table().run();',
    ],
    [
      'a new invocation can see the write after the first read',
      'const table = { rows: ["abc"], take() { const value = this.rows[0].at(0); this.rows[0] = [7]; return value; }, '
      + 'run() { this.take(); return this.take(); } }; return table.run();',
    ],
  ].flatMap(([name, body]) => ['usage-pure', 'usage-global'].map(method => [
    `${ name }/${ method }`,
    body,
    'read()',
    7,
    '',
    [],
    'delete Array.prototype.at; delete String.prototype.at;',
    method,
  ])),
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
  for (const init of ['({ a: Array } as any)', '({ a: Array } satisfies any)', '({ a: Array }!)']) {
    const input = scenarioSource(`let hits = 0;
      const { a: { of: { name: v } } = (hits++, { of: { name: 'fallback' } }) } = ${ init };
      export const r = [v, hits]; export const effects = [];`);
    for (const [host, code] of await outputs(input, 'usage-pure', false, true)) {
      if (repeatsDefaultPass(host)) continue;
      const result = await transformAsync(code, { filename: 'receiver.ts', configFile: false, babelrc: false, plugins: [lower] });
      const file = path.join(directory, `typed-receiver-${ index++ }.mjs`);
      await fs.writeFile(file, result.code);
      const driver = path.join(directory, `typed-driver-${ index++ }.mjs`);
      await fs.writeFile(driver, `${ host === 'native' ? '' : 'delete Array.of;' }
        const { r, effects } = await import(${ JSON.stringify(pathToFileURL(file).href) }); export { r, effects };`);
      check(`typed initializer/${ init }/${ host }`, await runInWorker(driver, { strip: false }), 'OK|["of",0]|[]');
    }
  }
  for (const method of ['usage-pure', 'usage-global']) {
    const input = scenarioSource(`const rows: any[][] = [["ab"]];
      function id(v: any) { return v; }
      const c = rows.slice(), x = id(c!);
      c[0][0] = [7];
      export const r = x[0][0].at(0); export const effects = [];`);
    for (const [host, code] of await outputs(input, method, false, true)) {
      if (repeatsDefaultPass(host)) continue;
      const result = await transformAsync(code, { filename: 'alias.ts', configFile: false, babelrc: false, plugins: [lower] });
      const file = path.join(directory, `alias-${ index++ }.mjs`);
      await fs.writeFile(file, result.code);
      const driver = path.join(directory, `alias-driver-${ index++ }.mjs`);
      await fs.writeFile(driver, `${ host === 'native' ? '' : 'delete Array.prototype.at;' }
        const { r, effects } = await import(${ JSON.stringify(pathToFileURL(file).href) }); export { r, effects };`);
      check(`typed copy argument/${ method }/${ host }`, await runInWorker(driver, { strip: false }), 'OK|7|[]');
    }
  }
  // A repeated read or an effectful key can move the receiver default into the body.
  for (const declaration of ['enum', 'const enum']) for (const key of ['at', '[(hits++, "at")]']) {
    const input = scenarioSource(`const row = [1]; let hits = 0;
      function read({ at, ${ key }: second } = row) {
        ${ declaration } row { Zero }
        return [typeof at, at === second, hits];
      }
      export const r = read(); export const effects: string[] = [];`);
    for (const [host, code] of await outputs(input, 'usage-pure', false, true)) {
      if (repeatsDefaultPass(host)) continue;
      const result = await transformAsync(code, { filename: 'parameter.ts', configFile: false, babelrc: false, plugins: [lower] });
      const file = path.join(directory, `enum-default-${ index++ }.mjs`);
      await fs.writeFile(file, result.code);
      check(
        `parameter default/${ declaration }/${ key }/${ host }`,
        await runInWorker(file, { strip: false }),
        `OK|["function",true,${ key === 'at' ? 0 : 1 }]|[]`,
      );
    }
  }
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
