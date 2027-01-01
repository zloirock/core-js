// The element's type and each nested receiver survive capture and loop-head relocation.
// Rebinding a name preserves its captured value; writes and handouts keep field flow wide.
// Opaque names stand for untyped inputs; incompatible writes deliberately test legal JS
// that TypeScript rejects. Positive receiver families were checked against TypeScript.
import { createChecker, resolvePure } from './harness.mjs';
import { collectFileCensus } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { escapedCtorReferencesReducer, mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import { collectPrePassSites as collectBabelPrePassSites, createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { collectPrePassSites, createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';

const { checkDeep, finish, runBoth } = createChecker('positional-element-types');
const rows = [
  ...[
    ['named replacement', 'function patch(a) { a.slice = () => "xy"; } format(patch);', null],
    ['named function', 'function fake() { return "xy"; } format(a => { a.slice = fake; });', null],
    ['function under a computed key', 'function fake() { return "xy"; } format(a => { const k = ["slice"][0]; a[k] = fake; });', null],
    ['directives', 'function patch(a) { "use client"; "use strict"; a.slice = () => "xy"; } format(patch);', null],
    ['typed receiver', 'format(a => { (a.slice as any) = () => "xy"; });', null],
    ['typed this', 'function patch(this: unknown, a) { a.slice = () => "xy"; } format(patch);', null],
    ['computed in a callback', 'format(a => { ["slice"].forEach(k => { a[k] = () => "xy"; }); });', null],
    ['conditional replacement', 'format(a => { if (a.length) a[Object.keys({ slice: 1 })[0]] = () => "xy"; });', null],
    ['computed after a read', 'format(a => { const k = ["slice"][0]; const orig = a[k]; a[k] = () => "xy"; });', null],
    ['computed function result', 'function make() { return () => "xy"; } format(a => { a[["slice"][0]] = make(); });', null],
    ['different methods', 'format(a => { a.slice = () => "xy"; a.join = () => [7]; });', null],
    ['named function before a flag', 'function fake() { return "xy"; } format(a => { a.slice = fake; a.patched = true; });', null],
    ['named function after a flag', 'function fake() { return "xy"; } format(a => { a.patched = true; a.slice = fake; });', null],
    ['computed flag first', 'format(a => { a[Object.keys({ note: 1 })[0]] = 1; a.slice = () => "xy"; });', null],
    ['iterator first', 'format(a => { a[Symbol.iterator] = () => 1; a.slice = () => "xy"; });', null],
    ['conditional flag first', 'format(a => { a.note ??= () => 1; a.slice = () => "xy"; });', null],
    ['second replacement', 'format(a => { a.note = () => 1; a.slice = () => "xy"; });', null],
    ['computed between flags', 'format(a => { a.title = 1; a[Object.keys({ slice: 1 })[0]] = () => "xy"; a.time = 2; });', null],
    ...[
      ['flag last', 'a.note = () => 1; a.time = 0;'],
      ['flag first', 'a.time = 0; a.note = () => 1;'],
      ['same property', 'a.note = () => 1; a.note = () => 2;'],
      ['other function', 'a.one = 1; a.two = 2; a.three = 3;', 'function other(a, k) { a[k] = 1; }'],
      ['outer variable', 'a.one = 1; a.two = 2; a.three = 3;', 'const a = {}; a[Object.keys({ note: 1 })[0]] = 1;'],
      ['inner variable', 'a.one = 1; a.two = 2; { const a = {}; a[Object.keys({ note: 1 })[0]] = 1; } a.three = 3;'],
    ].map(([label, writes, setup = '']) => [
      label,
      `function patch(a) { a.slice = () => "xy"; } ${ setup } format(a => { ${ writes } return a.length; });`,
      'Array',
    ]),
    ['wrapped other key', 'format(a => { const k = ("note"); a[k] = () => "xy"; });', 'Array'],
    ['symbol key', 'format(a => { a[Symbol.iterator] = () => 1; });', 'Array'],
    ['same value', 'format(a => { a.slice = a.slice; });', 'Array'],
    ['present method', 'format(a => { a.slice ??= () => "xy"; });', 'Array'],
    ['wrapped receiver', 'format(a => { (a).slice = () => "xy"; });', null],
    ['computed replacement', 'format(a => { const k = Object.keys({ slice: 1 })[0]; a[k] = () => "xy"; });', null],
    ['other method', 'format(a => { a.join = () => [7]; });', 'Array'],
    ['constant unrelated key', 'format(a => { const k = "note"; a[k] = () => "xy"; });', 'Array'],
    ['read only', 'function patch(a) { a.slice = () => "xy"; } format(a => a.length);', 'Array'],
    ['different writes', 'format(a => { a.join = () => [7]; }); format(a => { a.slice = () => "xy"; });', null],
  ].map(([label, calls, expected]) => [
    `callback on an array before a method call: ${ label }`,
    `function format(change) {
       const keys = Object.keys({ p: 1 });
       keys.slice(0, 3).at(0);
       change(keys);
       keys.slice(0, 3).at(0);
     }
     ${ calls }`,
    ['Array', expected],
  ]),
  ...[
    ['wrapped argument', 'change((keys))', null],
    ['wrapped callee', '(change)(keys)', null],
    ['asserted argument', 'change(keys as string[])', null],
    ['asserted callee', '(change as any)(keys)', null],
    ['second argument', 'change({}, keys)', 'Array'],
    ['reassigned parameter', 'change = a => a.length; change(keys)', 'Array'],
  ].map(([label, call, expected]) => [
    `callback binding before a method call: ${ label }`,
    `function format(change) {
       const keys = Object.keys({ p: 1 });
       ${ call };
       keys.slice(0, 3).at(0);
     }
     format(a => { a.slice = () => "xy"; });`,
    [expected],
  ]),
  [
    'an invoked callback result can install a method on the original parameter',
    'function format(change) { const keys = Object.keys({ p: 1 }); change(keys)(); keys.slice(0).at(0); } '
      + 'format(a => () => { a.slice = () => "xy"; });',
    [null],
  ],
  [
    'a callback can replace a method on a regular expression',
    'function match(change) { const re = new RegExp("a"); change(re); re.exec("a").at(0); } match(re => { re.exec = () => "xy"; });',
    [null],
  ],
  [
    'a callback can make join return an array',
    'function format(change) { const keys = Object.keys({ p: 1 }); change(keys); keys.join("/").at(0); } format(a => { a.join = () => [7]; });',
    [null],
  ],
  ...[
    ['"def"', ['row[0] = [7]', '(row as any)[0] = [7]', 'row.reverse()', 'row[`0`] = [7]']],
    ['[7]', ['row[0] = [7]', '(row as any)[0] = [7]', 'row.reverse()', 'row[k] = [7]']],
  ].flatMap(([second, changes]) => changes.map(write => [
    `a local declaration before a row change: ${ write } with ${ second }`,
    `const rows = [["abc", ${ second }]]; function visit(row) { var k = 0; ${ write }; }
     const picked = rows.at(-1); visit(picked); for (const [value] of rows) value.at(0);`,
    ['Array', null],
  ])),
  [
    'a cell written through at is read by an ordinary index',
    'const rows = [["abc"]]; rows.at(0)[0] = [7]; rows[0][0].at(0);',
    ['Array', null],
  ],
  [
    'the selected list may be the changed one',
    'const a = ["abc"], b = ["def"]; a[0] = [7]; const row = flag ? a : b; row[0].at(0);',
    [null],
  ],
  [
    'a fresh alternative keeps the selected row local',
    'const rows = [["abc"]]; const list = flag ? [["other"]] : rows; list[0][0].at(0);',
    ['string'],
  ],
  [
    'a parenthesized name keeps the assignment source',
    'const c = { row: ["abc"] }; let row; ({ row } = c); c.row[0] = [7]; (row)[0].at(0);',
    [null],
  ],
  [
    'a row extracted in a method is changed after the first read',
    'class G { rows = [["abc"]]; run() { const [row] = this.rows; this.rows[0][0].at(0); row[0] = [7]; '
    + 'this.rows[0][0].at(0); } } new G().run();',
    ['string', null],
  ],
  [
    'a saved iterator result exposes only the written column',
    'class G { rows = [["abc", "def"]]; run() { const n = (this.rows.values()).next(); n.value[1] = [7]; '
    + 'this.rows[0][0].at(0); this.rows[0][1].at(0); } } new G().run();',
    ['string', null],
  ],
  [
    'a selected row can change after it is captured',
    'const rows = [["abc"]]; const row = rows.at(0); row[0] = [7]; const v = rows[0][0]; v.at(0);',
    ['Array', null],
  ],
  [
    'changing a different selected row preserves the indexed cell',
    'const rows = [["abc"], ["def"]]; rows.at(1)[0] = [7]; rows[0][0].at(0);',
    ['Array', 'string'],
  ],
  [
    'a destructured field can refer to an updated array',
    'const row = [[7], 0]; const src = { w: row }; row[0] = "xy"; const { w: [first] } = src; first.at(-1);',
    [null],
  ],
  [
    'a delegated static write reaches a shallow copy',
    'class C { static rows = [["abc"]]; static run() { this.change(); } static change() { this.rows[0][0] = [7]; } } '
      + 'const list = C.rows.slice(); C.run(); list[0][0].at(0);',
    [null],
  ],
  [
    'a method replaces a row before the copy',
    'class C { static rows = [["abc"]]; static change() { this.rows[0] = [[7]]; } } '
      + 'C.change(); const list = C.rows.slice(); list[0][0].at(0);',
    [null],
  ],
  [
    'an object method writes a cell shared by an earlier copy',
    'const box = { rows: [["abc"]], change() { this.rows[0][0] = [7]; } }; '
      + 'const list = box.rows.slice(); box.change(); list[0][0].at(0);',
    [null],
  ],
  [
    'an extracted arrow writes a cell shared by an earlier copy',
    'class C { rows = [["abc"]]; change = () => { this.rows[0][0] = [7]; }; } const box = new C(); '
      + 'const { change } = box; const list = box.rows.slice(); change(); list[0][0].at(0);',
    [null],
  ],
  [
    'an object setter writes a cell shared by an earlier copy',
    'const box = { rows: [["abc"]], set value(v) { this.rows[0][0] = v; } }; '
      + 'const list = box.rows.slice(); box.value = [7]; list[0][0].at(0);',
    [null],
  ],
  [
    'an iterator spread after a leading value still hands out its rows',
    'const rows = [["abc"]]; const box = { it: rows.values() }; [0, ...box.it][1][0] = [7]; rows[0][0].at(0);',
    [null],
  ],
  [
    'the loop target can write a column other than the first',
    'const rows = [["a", "b"]]; const box = {}; for (box.row of rows.values()) box.row[1] = [7]; for (const [, v] of rows) v.at(0);',
    [null],
  ],
  [
    'a setter can change the array even when the descriptor has a harmless getter',
    'Object.defineProperty(Object.prototype, "u", { get() { return 1; }, set(v) { this[0] = [7]; } }); '
      + 'const names = ["abc"]; names.u = 1; for (const v of names) v.at(0);',
    [null],
  ],
  [
    'an inherited getter that only reads the receiver preserves its elements',
    'Object.defineProperty(Object.prototype, "u", { get() { return this.x; } }); '
      + 'const names = ["abc"]; use(names.u); for (const v of names) v.at(0);',
    ['string'],
  ],
  [
    'an earlier caller changes the array returned by a later call',
    'class G { static names = ["abc"]; } function read(p) { if (p) return G.names; return ["d"]; } '
      + 'const leak = read(true); leak[0] = [7]; const names = read(true); names[0].at(0);',
    [null],
  ],
  [
    'a method captures a row in a nested block',
    'class A { static a = [["abc"]]; static r() { if (ok) { const x = this.a[0]; x[0] = [7]; } return this.a[0][0].at(0); } } A.r();',
    [null],
  ],
  [
    'calling an extracted arrow that writes a different field preserves the array',
    'class L { names = ["abc"]; other = [1]; label = () => { this.other[0] = [7]; }; } '
      + 'const p = new L(); const { names, label } = p; label(); names[0].at(0);',
    ['string'],
  ],
  [
    'replacing the value on an iterator result leaves the source alone',
    'const rows = [["abc"]]; const it = rows.values(); const n = it.next(); n.value = [[7]]; rows[0][0].at(0);',
    ['string'],
  ],
  [
    'a factory stores a row but the outer name is never used',
    'let leak; function make() { return { rows: [leak = ["abc"]] }; } for (const row of make().rows) row[0].at(0);',
    ['string'],
  ],
  [
    'a factory stores a row that escapes through another call',
    'let leak; function make() { return { rows: [leak = ["abc"]] }; } for (const row of make().rows) { ext(leak); row[0].at(0); }',
    [null],
  ],
  [
    'a static field can share its array with an importer',
    'export const shared = ["abc"]; class C { static a = shared; } export function read() { return C.a[0].at(0); }',
    [null],
  ],
  [
    'a literal in the static field creates a fresh array on each call',
    'function run() { class C { static a = ["abc"]; } use(C.a[0].at(0)); C.a[0] = [7]; } run(); run();',
    ['string'],
  ],
  [
    'a function copied by object rest can return the extracted array',
    'class List { names = ["a"]; read = () => this.names; } const p = new List(); const { names, ...rest } = p; '
      + 'rest.read()[0] = [7]; use(names[0].at(0));',
    [null],
  ],
  [
    'a destructured callback can still replace an element',
    'class Point { names = ["a"]; change = () => { this.names[0] = [7]; }; } const p = new Point(); '
      + 'const { change, names } = p; change(); use(names[0].at(0));',
    [null],
  ],
  [
    'the constructor extracted beside an array can install a setter',
    'class Point { names = ["a"]; } const p = new Point(); const { constructor: C, names } = p; '
      + 'Object.defineProperty(C.prototype, "x", { set() { this.names[0] = [9]; } }); p.x = 1; use(names[0].at(0));',
    [null],
  ],
  [
    'the prototype extracted beside an array can install a setter',
    'class Point { names = ["a"]; } const p = new Point(); const { __proto__: proto, names } = p; '
      + 'Object.defineProperty(proto, "x", { set() { this.names[0] = [9]; } }); p.x = 1; use(names[0].at(0));',
    [null],
  ],
  [
    'an optional call to an installed handler changes a later element',
    'class Table { rows = ["abc", "def"]; step = ""; constructor(fn) { this.step = fn; } } '
      + 'const t = new Table(function () { this.rows[1] = [7]; }); for (const x of t.rows) { use(x.at(0)); t.step?.(); }',
    [null],
  ],
  [
    'an inherited getter reaches the array through a subclass getter',
    'class Base { static get first() { return this.items; } } '
      + 'class Table extends Base { static rows = ["abc"]; static get items() { return this.rows; } } '
      + 'Table.first[0] = [7]; use(Table.rows[0].at(0));',
    [null],
  ],
  [
    'a legacy getter can change an element on the receiving array',
    'const p = Object.getPrototypeOf([]); p.__defineGetter__("info", function () { this[0] = [7]; return 1; }); '
      + 'function f(t) { const rows = ["abc"]; rows.label = t; use(rows.info); for (const x of rows) use(x.at(0)); } f("x");',
    [null],
  ],
  [
    'an inherited getter can run when reading a different property',
    'Object.defineProperty(Object.getPrototypeOf([]), "info", { get() { this[0] = [7]; return 1; } }); '
      + 'function f(t) { const rows = ["abc"]; rows.label = t; use(rows.info); for (const x of rows) use(x.at(0)); } f("x");',
    [null],
  ],
  [
    'a property pattern can invoke an inherited getter',
    'Object.defineProperty(Object.prototype, "info", { get() { this[0] = [7]; return 1; } }); '
      + 'function f(t) { const rows = ["abc"]; rows.label = t; const { info } = rows; use(info); '
      + 'for (const x of rows) use(x.at(0)); } f("x");',
    [null],
  ],
  [
    'deleting an own field exposes the setter on the prototype',
    'Object.defineProperty(Object.prototype, "name", { set(v) { this.rows[0] = [7]; } }); '
      + 'function f(t) { const box = { name: "a", rows: ["abc"] }; delete box.name; box.name = "b"; '
      + 'box.rows.label = t; for (const x of box.rows) use(x.at(0)); } f("x");',
    [null],
  ],
  [
    'a missing destructured parameter takes its default array',
    'const o = { names: ["abc"] }; function f([x = o.names]) { return x; } o.names[0] = [7]; const a = f([]); use(a[0].at(0));',
    [null],
  ],
  [
    'a factory can expose a row in its array initializer',
    'let leak; function make() { return { rows: [leak = ["abc"]] }; } '
      + 'for (const row of make().rows) { leak[0] = [7]; use(row[0].at(0)); }',
    [null],
  ],
  [
    'a factory getter can expose the iterable even when its result is copied',
    'let leak; function make() { return { get rows() { return leak = [["abc"]]; } }; } '
      + 'for (const row of make().rows.slice()) { leak[0][0] = [7]; use(row[0].at(0)); }',
    [null],
  ],
  [
    'a setter above Array.prototype can change an element before the loop',
    'Object.setPrototypeOf(Object.getPrototypeOf([]), { set label(v) { this[0] = [7]; } }); '
      + 'const box = { rows: ["abc"] }; box.rows.label = "x"; for (const x of box.rows) use(x.at(0));',
    [null],
  ],
  [
    'changing a shared row after the copy in the same method reaches the copy',
    'class C { rows = [["abc"]]; run() { const a = this.rows.slice(); this.rows[0][0] = [7]; use(a[0][0].at(0)); } } new C().run();',
    [null],
  ],
  [
    'a closure still sees the shared static row change through another reference',
    'class G { static rows = [["abc"]]; static read() { const a = this.rows.slice(); return () => use(a[0][0].at(0)); } } '
      + 'const b = G.rows; const read = G.read(); b[0][0] = [7]; read();',
    [null],
  ],
  [
    'assigning the field before slicing exposes the shared row',
    'function make() { return { rows: [["abc"]] }; } let a; for (const row of (a = make().rows).slice()) '
      + '{ a[0][0] = [7]; use(row[0].at(0)); }',
    [null],
  ],
  [
    'a method installed by Object.assign can delegate through super',
    'const a = ["abc"]; Object.assign(a, { __proto__: { reset() { this[0] = [7]; } }, m() { this.x = 1; super.reset(); } }); '
      + 'a.m(); for (const v of a) v.at(0);',
    [null],
  ],
  [
    'a caller can receive a modified array from an early return',
    'const box = { names: ["abc"] }; function read(p) { if (p) return box.names; return ["d"]; } '
      + 'box.names[0] = [7]; const names = read(true); names[0].at(0);',
    [null],
  ],
  [
    'writing the shared cell reaches the captured row in the copy',
    'class G { static rows = [["abc"]]; static change() { this.rows[0][0] = [7]; } }'
      + 'const copy = G.rows.slice(); function read() { copy[0][0].at(0); } G.change(); read();',
    [null],
  ],
  [
    'the iterator result holds the shared row',
    'const rows = [["abc"]]; const it = rows.values(); const r = it.next(); r.value[0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'a generator can hand out the flat array',
    'const rows = ["abc"]; function* get() { yield rows; } get().next().value[0] = [7]; for (const v of rows) v.at(0);',
    [null],
  ],
  [
    'a callback hands out a field named length',
    'function change(a) { a[0] = [7]; } const rows = [{ length: ["abc"] }]; '
      + 'rows.forEach(x => change(x.length)); for (const { length: [v] } of rows) v.at(0);',
    [null],
  ],
  [
    'an installed prototype method can change the instance field',
    'Object.prototype.change = function () { this.items[0] = [7]; }; class S { items = ["abc"]; } '
      + 'const s = new S(); s.change(); for (const v of s.items) v.at(0);',
    [null],
  ],
  [
    'row read through its at method',
    'const rows = [["a"]]; rows[0][0] = [7]; for (const row of rows) row.at(0).at(0);',
    [null, 'Array'],
  ],
  [
    'the row escapes through a member in the loop head',
    'const rows = [["abc"]]; const box = {}; for (box.row of rows.values()) box.row[0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'an iterator can hand the row out through a spread',
    'const rows = [["abc"]]; const box = { it: rows.values() }; [...box.it][0][0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'a field holding the keys of an object sees replacement of a key',
    'const keys = Object.keys({ a: 1 }); const box = { keys }; keys[0] = [7]; for (const key of box.keys) key.at(0);',
    [null],
  ],
  [
    'a computed index in a shallow copy of each row still reaches the shared inner array',
    'const rows = [[["abc"]]]; const copies = rows.map(row => row.slice()); let i = 0; copies[0][i][0] = [7]; rows[0][0][0].at(0);',
    [null],
  ],
  [
    'writing into the row in an entries tuple changes the original',
    'const rows = [["abc"]]; const pair = rows.entries().next().value; pair[1][0] = [7]; rows[0][0].at(0);',
    [null],
  ],
  [
    'a setter updates a different object even in the presence of symbols and prototypes',
    `const state = {};
    function set(get, key, value) { get()[key] = value; }
    function save(key, value) { set(() => state, key, value); }
    save(Symbol("other"), Object.getPrototypeOf({}));
    const rows = ["abc"];
    for (const value of rows) value.at(0);`,
    ['string'],
  ],
  [
    'a method argument can update the field before the element is selected',
    `class Table {
      static names = ["ann"];
      static set() { this.names[0] = [7]; return 0; }
      static run() { this.names.at(this.set()).at(0); }
    }
    Table.run();`,
    // The outer call sees the changed cell. The inner call always receives the field array.
    [null, 'Array'],
  ],
  [
    'the method changes the original through a held row',
    'class G{names=[["ann","bob"]];first(){const row=this.names[0];row[0]=[7];return this.names[0][0].at(0)}}use(new G().first());',
    [null],
  ],
  [
    'a reassigned wrapper can restore a shallow copy',
    'const rows=[["abc"]];const copy=rows.slice();let box={copy};box.copy=[[[1]]];box={copy};box.copy[0][0]=[7];use(rows[0][0].at(0));',
    [null],
  ],
  [
    'a method writes through a different field before the declaration',
    'const rows = ["abc"]; const box = { rows, other: [1], change() { this.other[0] = [7]; } }; '
      + 'box.change(); const [v] = rows; v.at(0);',
    ['string'],
  ],
  [
    'a captured row sees the write before the second declaration',
    'const rows = [["abc"]]; const [row] = rows; rows[0][0] = [7]; const [v] = row; v.at(0);',
    [null],
  ],
  [
    'iterating a copy of a getter result after changing a shared cell',
    'class T { rows = [["abc"]]; get items() { return this.rows; } } const t = new T(); '
      + 'const a = t.items.slice(); t.rows[0][0] = [7]; for (const x of a) use(x[0].at(0));',
    [null],
  ],
  [
    'a setter during a compound assignment replaces the element',
    'const o = { rows: ["abc"], get items() { return this.rows; }, set n(x) { this.rows[0] = [x]; } }; '
      + 'o.n += 2; use(o.items[0].at(0));',
    [null],
  ],
  [
    'parentheses around the unused label preserve the indexed element',
    'function read(text) { const box = { rows: ["abc"] }; (box.rows.label) = text; use(box.rows[0].at(0)); } read("x");',
    ['string'],
  ],
  [
    'a setter for a different property leaves the element alone',
    'Object.defineProperty(Array.prototype, "other", { set(x) { this[0] = x; } }); '
      + 'function read(label) { const box = { rows: ["abc"] }; box.rows.label = label; use(box.rows[0].at(0)); } read("x");',
    ['string'],
  ],
  [
    'a setter on a separate array cannot receive the label',
    'const other = []; Object.defineProperty(other, "label", { set(x) { this[0] = x; } }); '
      + 'const box = { rows: ["abc"] }; box.rows.label = "x"; use(box.rows[0].at(0));',
    ['string'],
  ],
  [
    'an unrelated object property does not expose a labeled array',
    'function run(text) { const box = { name: "ok", rows: ["abc"] }; box.rows.label = text; use(box.name); '
      + 'box.rows[0].at(0); } run("x");',
    ['string'],
  ],
  [
    'a type assertion around an installed method assignment target',
    'const a = ["abc"]; Object.assign(a, { reset(this: any) { (this[0] as any) = [7]; } }); (a as any).reset(); '
      + 'for (const v of a) v.at(0);',
    [null],
  ],
  ['values of a changed array', 'const rows = ["a"]; rows[0] = [7]; for (const v of rows.values()) v.at(0);', [null]],
  ['an appended object row', 'const rows = [{ v: "abc" }]; rows[1] = { v: [7] }; for (const { v } of rows) v.at(0);', [null]],
  [
    'class field changed through this',
    'class Store { items = ["a"]; read() { this.items[0] = [7]; for (const x of this.items) x.at(0); } }',
    [null],
  ],
  ['a conditional row', 'const a = ["a"], b = ["b"]; a[0] = [7]; for (const [v] of [flag ? a : b]) v.at(0);', [null]],
  [
    'overwriting a cell through a filtered copy',
    'const rows = [["a"]]; const view = rows.filter(Boolean); view[0][0] = [7]; for (const [v] of rows.slice()) v.at(0);',
    [null],
  ],
  [
    'a cell selected by a dynamic index belongs to the shared row',
    'const rows = [["abc"]]; const copy = rows.slice(); let i = 0; copy[i][0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'an iterator stored in a field observes a later write',
    'const rows = ["abc"]; const box = { it: rows.values() }; rows[0] = [7]; for (const v of box.it) v.at(0);',
    [null],
  ],
  [
    'a numeric property pattern captures a shared row from a shallow copy',
    'const rows = [["abc"]]; const { 0: first } = rows.slice(); first[0] = [7]; rows[0][0].at(0);',
    [null],
  ],
  [
    'the numeric property in a declaration selects the same row as an index',
    'const rows = [["abc"]]; const { 0: row } = rows; const next = row; next.splice(0, 1, [7]); for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'a destructured object may share the same array',
    'class Point { names = ["a"]; meta = { list: this.names }; } const p = new Point(); '
      + 'const { meta, names } = p; meta.list[0] = [7]; use(names[0].at(0));',
    [null],
  ],
  [
    'spreading a slice into a call exposes the original row',
    'function change(r) { r[0] = [9]; } const rows = [["abc"]]; change(...rows.slice()); use(rows[0][0].at(0));',
    [null],
  ],
  [
    'an alias of a conditional getter result changes the stored element',
    'const ready = true; const config = { table: { rows: ["abc"], get items() { return ready ? this.rows : []; } } }; '
      + 'const r = config.table.items; r[0] = [7]; use(config.table.rows[0].at(0));',
    [null],
  ],
  [
    'two calls can return the same array by reference',
    'function id(x) { return x; } const r = ["abc"]; const a = id(r); const b = id(r); b[0] = [7]; use(a[0].at(0));',
    [null],
  ],
  [
    'a copy assigned to a local shares the changed row with the instance',
    'class G { rows = [["abc"]]; } const g = new G(); let a; a = g.rows.slice(); g.rows[0][0] = [7]; a[0][0].at(0);',
    [null],
  ],
  [
    'a row replacement before reading through an immediately invoked function',
    'class G { rows = [["abc"]]; } const g = new G(); let a = [["x"]]; a = (() => g.rows)(); g.rows[0] = [[7]]; a[0][0].at(0);',
    [null],
  ],
  [
    'an instance field calls a function that writes through its constructor',
    'function change() { this.constructor.names[0] = [7]; } class G { static names = ["abc"]; run = change;'
      + 'static first() { return this.names[0].at(0); } } const g = new G(); g.run(); G.first();',
    [null],
  ],
  [
    'a defaulted parameter reassigned to the changed static field',
    'class G { static names = ["abc"]; static change() { this.names[0] = [7]; } }'
      + 'function read(names = ["d"]) { G.change(); names = G.names; names[0].at(0); } read();',
    [null],
  ],
  [
    'the constructor changes a static field through new.target',
    `class G {
       static names = ["abc"];
       constructor() { new.target.names[0] = [7]; }
       static first() { return this.names[0].at(0); }
     }
     new G(); G.first();`,
    [null],
  ],
  [
    'the copy iterator is independent of an unrelated computed store',
    'function change(get, key) { get()[key] = 2; } const rows = [["abc"]]; let copy = rows.slice(); for (const [v] of copy) v.at(0);',
    ['string'],
  ],
  [
    'a copy of the default parameter still holds its row',
    'function read(rows = [["abc"]]) { const c = rows.slice(); c[0][0] = [7]; for (const [v] of rows) v.at(0); } read();',
    [null],
  ],
  [
    'passing a mapped field to a writer can change the original row',
    'function change(row) { row[0] = [7]; } const rows = [{ items: ["abc"] }]; const mapped = rows.map(row => row.items); '
      + 'change(mapped[0]); for (const { items: [v] } of rows) v.at(0);',
    [null],
  ],
  [
    'each projection preserves the identity of the nested array',
    'function change(a) { a[0] = [7]; } const rows = [{ a: { b: ["abc"] } }]; '
      + 'const first = rows.map(r => r.a); const second = first.map(x => x.b); '
      + 'change(second[0]); for (const { a: { b: [v] } } of rows) v.at(0);',
    [null],
  ],
  [
    'the copy captures its source on assignment to a previously declared name',
    'const rows = [["abc"]]; let copy; rows[0] = [[7]]; copy = rows.slice(); copy[0][0].at(0);',
    [null],
  ],
  [
    'an inherited static method can observe writes through the subclass',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
    }
    class Derived extends Table {}
    Derived.names[0] = [7];
    Table.first();`,
    [null],
  ],
  [
    'a write through the instance constructor reaches the static field',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
    }
    const table = new Table();
    table.constructor.names[0] = [7];
    Table.first();`,
    [null],
  ],
  [
    'a subclass can call the inherited writer during static initialization',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
      static change() { this.names[0] = [7]; }
    }
    class Extended extends Table {
      static { super.change(); }
    }
    Table.first();`,
    [null],
  ],
  [
    'a constructor obtained by destructuring can replace a static cell',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
    }
    const table = new Table();
    const { constructor: Owner } = table;
    Owner.names[0] = [7];
    Table.first();`,
    [null],
  ],
  [
    'a possible alias of the wrapper does not prove that the copy was replaced',
    `const rows = [["abc"]];
    const box = { copy: rows.slice() };
    let other = { copy: [["other"]] };
    if (flag) other = box;
    other.copy = [["new"]];
    box.copy[0][0] = [7];
    rows[0][0].at(0);`,
    [null],
  ],
  [
    'a repeated call to a nested reader can observe its previous write',
    `class Table {
      static names = ["ann"];
      static take() { use(this.names[0].at(0)); this.names[0] = [7]; }
      static show() { this.take(); }
      static run() { this.show(); this.show(); }
    }
    Table.run();`,
    [null],
  ],
  [
    'the constructor inherited from a base can write a static field',
    `class Base { constructor() { this.constructor.names[0] = [7]; } }
    class Table extends Base {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
    }
    new Table();
    Table.first();`,
    [null],
  ],
  [
    'a computed field name can hold a shallow copy that shares its rows',
    'const rows = [["abc"]]; const key = "c"; const box = { [key]: rows.slice() }; box.c[0][0] = [7]; rows[0][0].at(0);',
    [null],
  ],
  [
    'a write through a function returning an unrelated array cannot change iteration',
    'function w(get,k,x){get()[k]=x}w(()=>[],0,1);const rows=["abc"];for(const x of rows)use(x.at(0));',
    ['string'],
  ],
  [
    'a mutator receives the array returned by shift on a temporary literal',
    'const rows = ["abc"]; [rows].shift().unshift([7]); const [v] = rows; v.at(0);',
    [null],
  ],
  [
    'a temporary literal holds another array',
    'const rows = ["abc"]; const other = ["def"]; [other].pop()[0] = [7]; const [v] = rows; v.at(0);',
    ['string'],
  ],
  [
    'an uncalled writer has no access to the array in a declaration',
    'function write(get) { get()[0] = 2; } const rows = ["abc"]; const [value] = rows; value.at(0);',
    ['string'],
  ],
  [
    'a writer receives another array through a callback',
    'function write(get) { get()[0] = 2; } const rows = ["abc"]; write(() => [1]); const [value] = rows; value.at(0);',
    ['string'],
  ],
  [
    'two calls to a method that reads one cell keep the field type',
    'class G { rows = [["abc"]]; read() { return this.rows[0][0].at(0); } } const g = new G(); g.read(); g.read();',
    ['string'],
  ],
  [
    'reading a shared cell through a local copy preserves both string receivers',
    'class G { rows = [["abc"]]; run() { const copy = this.rows.slice(); copy[0][0].at(0); '
    + 'return this.rows[0][0].at(0); } } new G().run();',
    ['string', 'string'],
  ],
  ...[
    'this.rows[0][0].trim();',
    'const x = this.rows[0] || [];',
    'const copy = [...this.rows];',
    'const copy = this.rows.slice(); copy[0] = [[7]];',
    'JSON.stringify(this.rows);',
    'Object.keys(this.rows);',
    'const row = this.rows[0]; const box = { row }; box.row = [7];',
    'const row = this.rows[0]; const box = {}; box.row = row;',
    'const row = this.rows[0]; const inner = { row }; const outer = { inner }; outer.inner.row = [7];',
    'const list = this.rows; const copy = [...list]; copy[0] = [[7]];',
    'Array.isArray(this.rows);',
    'const row = this.rows[0]; const box = { row }; void box.row[0];',
    'for (const row of this.rows.values()) use(row[0]);',
    'for (const [, row] of this.rows.entries()) use(row[0]);',
    // eslint-disable-next-line no-template-curly-in-string -- the source under test contains an interpolated template
    '`${this.rows[0][0]}`;',
  ].map(read => [
    `the cell stays a string after ${ read }`,
    `class G { rows = [["abc"]]; run() { ${ read } return this.rows[0][0].at(0); } } new G().run();`,
    ['string'],
  ]),
  [
    'an arrow can read a field without replacing its elements',
    'class G { rows = [["abc"]]; view = () => this.rows[0][0].trim(); read() { return this.rows[0][0].at(0); } } '
    + 'const g = new G(); g.view(); g.read();',
    ['string'],
  ],
  ...[0, 1].map(column => [
    `repeated loops over the same list update only column ${ column }`,
    `class G {
      rows = [${ '["abc", "def"],'.repeat(10) }];
      run() {
        ${ Array.from({ length: 10 }, (_, i) => `const row${ i } = this.rows[${ i }];`).join(' ') }
        const list = [${ Array.from({ length: 10 }, (_, i) => `row${ i }`).join(', ') }];
        ${ `for (const row of list) row[${ column }] = [7];`.repeat(7) }
        return this.rows[0][0].at(0);
      }
    } new G().run();`,
    [column ? 'string' : null],
  ]),
  ...[
    'const f = () => { this.copy()[0][0] = [7]; };',
    'this.late();',
  ].map(read => [
    `reading an inherited field after ${ read }`,
    'class B { rows = [["abc"]]; trim = () => this.rows[0][0].trim(); copy() { return this.rows.slice(); } '
    + `async late() { return this.rows; } run() { ${ read } } } class G extends B { read() { return this.rows[0][0].at(0); } } `
    + 'const g = new G(); g.run(); g.read();',
    ['string'],
  ]),
  [
    'a method-only subclass keeps the inherited arrow field precise',
    'class B { rows = [["abc"]]; trim = () => this.rows[0][0].trim(); } '
    + 'class G extends B { read() { return this.rows[0][0].at(0); } } const g = new G(); g.trim(); g.read();',
    ['string'],
  ],
  ...['let', 'var'].map(kind => [
    `the last of many lists reaches a shared ${ kind } loop binding`,
    `class G {
      rows = [["abc"]];
      run() {
        const row = this.rows[0];
        ${ kind === 'let' ? 'let x;' : '' }
        ${ Array.from({ length: 66 }, (_, i) => `const list${ i } = [${ i === 65 ? 'row' : '["other"]' }];`).join(' ') }
        ${ Array.from({ length: 66 }, (_, i) => `for (${ kind === 'var' ? 'var ' : '' }x of list${ i }) x[0] = [7];`).join(' ') }
        return this.rows[0][0].at(0);
      }
    } new G().run();`,
    [null],
  ]),
  [
    'a type assertion does not hide a captured row in a nested array',
    'const a = ["abc"];\n'
      + '// @ts-expect-error the write replaces an inferred string with an array\n'
      + 'a[0] = [7];\n'
      + 'class G { rows = [[a] as any]; read() { this.rows[0][0][0].at(0); } } new G().read();',
    [null],
  ],
  [
    'discarding the value of a private data field does not change a public row',
    'class G { rows = [["abc"]]; #x = ["x"]; sub() { void this.#x; } run() { this.sub(); } '
    + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.run(); g.read();',
    ['string'],
  ],
  ...[
    'class H { static a = a; static read() { return this.a[0].at(0); } }',
    'const H = { a, read() { return this.a[0].at(0); } };',
  ].map(holder => [
    `a later shift cannot change the earlier read of the shared row: ${ holder }`,
    `function run() { const a = ["abc"]; ${ holder } const x = H.read(); a.unshift([7]); return x; } run();`,
    ['string'],
  ]),
  [
    'all calls to the static reader precede the change to the inherited row',
    'class B { static a = ["abc"]; } class G extends B { static read() { return this.a[0].at(0); } } '
    + 'G.read(); B.a[0] = [7];',
    ['string'],
  ],
  ...[false, true].map(before => [
    `the subclass writes its inherited row ${ before ? 'before' : 'after' } reading the alias`,
    `class Base { static names = ["ann"]; }
    class Table extends Base {
      static read() { const names = this.names; return names[0].at(0); }
      static change() { this.names[0] = [7]; }
    }
    ${ before ? 'Table.change(); Table.read();' : 'Table.read(); Table.change();' }`,
    [before ? null : 'string'],
  ]),
  [
    'an inherited getter with the same name as another class field can call the reader again',
    `class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } }
    function read(self) { return self.read(); } class B { static get a() { return read(this); } }
    class G extends B { static read() { return H.a[0].at(0); } static use() { return this.a; } }
    G.read(); H.mutate(); G.use();`,
    [null],
  ],
  [
    'an uncalled parent method leaves the inherited data intact',
    `const a = ["abc"]; class B { static size = 1; static set() { this.size = a; } }
    class G extends B { static rows = a; static info() { return super.size; } static read() { return this.rows[0].at(0); } }
    G.info(); G.read();`,
    ['string'],
  ],
  ...['return super.size;', 'const d = super.defaults; return d.a;'].map(action => [
    `a delegated read of inherited data leaves a static row intact: ${ action }`,
    `const a = ["abc"]; class B { static size = 1; static defaults = { a: 2 }; }
    class G extends B { static rows = a; static info() { ${ action } } static run() { return this.info(); }
      static read() { return this.rows[0].at(0); } }
    G.run(); G.read();`,
    ['string'],
  ]),
  ...['return super.size;', 'const d = super.defaults; return d.a;'].map(action => [
    `reading inherited data leaves a static row intact: ${ action }`,
    `class B { static size = 2; static defaults = { a: 2 }; }
    class G extends B { static rows = ["abc"]; static info() { ${ action } } }
    G.info(); G.rows[0].at(0);`,
    ['string'],
  ]),
  ...['super.list[0] = [7];', 'super.list.unshift([7]);', 'const r = super.list; r[0] = [7];'].map(action => [
    `a static method can write a row shared with its parent: ${ action }`,
    `const a = ["abc"]; class B { static list = a; }
    class G extends B { static rows = a; static info() { ${ action } } static read() { return this.rows[0].at(0); } }
    G.info(); G.read();`,
    [null],
  ]),
  ...[64, 65].map(size => [
    `a static list with an alias and ${ size } rows respects the column budget`,
    `const a = ["x","y"], list = [${ '["x"],'.repeat(size - 1) }a], other = list;
    const box = { rows: other }; class H { static row = a; static read() { return this.row[0].at(0); } }
    for (const r of box.rows) { r[1] = "z"; r[2] = [7]; } H.read();`,
    [size === 65 ? null : 'string'],
  ]),
  ...['this.count++;', 'this.count = 1;', 'return this.f;'].map(action => [
    `a static helper cannot call the reader again: ${ action }`,
    `class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } }
    class G { static f = () => 1; static count = 0; static use() { ${ action } } static read() { return H.a[0].at(0); } }
    G.read(); H.mutate(); G.use();`,
    ['string'],
  ]),
  [
    'an alias of a list retains the column written by a loop',
    'const a = ["abc"], box = { rows: [a] }, rows = box.rows; '
    + 'class H { static row = a; static read() { return this.row[0].at(0); } } '
    + 'for (const row of rows) row[1] = [7]; H.read();',
    ['string'],
  ],
  ...[false, true].map(store => [
    `a getter beside many other accessors reads the row ${ store ? 'after' : 'without' } a setter call`,
    `class G {
      rows = [["abc"]];
      ${ Array.from({ length: 65 }, (_, i) => `get y${ i }() { return 1; }`).join(' ') }
      get x() { return this.rows[0][0].at(0); }
      set x(v) { this.rows[0][0] = [7]; }
      change() { this.x = 1; }
      read() { return this.x; }
    }
    const g = new G(); g.read(); ${ store ? 'g.change();' : '' } g.read();`,
    [store ? null : 'string'],
  ]),
  ...['this.id + x', 'this.format(x)', 'this.read()'].map(expr => [
    `a nested callback can repeat only the affected static read: ${ expr }`,
    `class H { static a = ["x"]; static patch() { this.a[0] = [7]; } }
    class G {
      static id = 1;
      static format(x) { return x + 1; }
      static read() { return H.a[0].at(0); }
      static process(list) { return list.map(x => ${ expr }); }
    }
    G.read(); H.patch(); G.process([1]);`,
    [expr === 'this.read()' ? null : 'string'],
  ]),
  [
    'a call to an inherited method leaves the unrelated static row unchanged',
    'class B { static f() { return 1; } } class G extends B { static rows = ["abc"]; '
    + 'static info() { return this.f(); } static read() { return this.rows[0].at(0); } } G.info(); G.read();',
    ['string'],
  ],
  [
    'the column written through a loop over a named list stays distinct',
    'const a = ["abc", "def"], list = [a]; class H { static row = a; static read() { return this.row[0].at(0); } } '
    + 'for (const v of list) v[1] = [7]; H.read();',
    ['string'],
  ],
  [
    'a nested loop through an object writes only the selected column',
    'const a = ["abc", "def"], box = { rows: [[a]] }; class H { static a = a; static read() { return this.a[0].at(0); } } '
    + 'for (const group of box.rows) for (const r of group) r[1] = [7]; H.read();',
    ['string'],
  ],
  [
    'a super call writing the other column keeps the captured string',
    'const a = ["abc", "def"]; class B { row = a; patch() { this.row[1] = [7]; } read() { return this.row[0].at(0); } } '
    + 'class G extends B { patch() {} run() { super.patch(); } } const g = new G(), other = new B(); g.run(); other.read();',
    ['string'],
  ],
  ...['Array', 'defaults', 'cfg.size', 'Symbol("g")'].map(init => [
    `an unused static field does not call the reader again: ${ init }`,
    'const defaults = {}, cfg = { size: 2 }; class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } } '
    + `class G { static T = ${ init }; static read() { return H.a[0].at(0); } } G.read(); H.mutate();`,
    ['string'],
  ]),
  ...[64, 65].flatMap(size => ['list', 'inline'].flatMap(source => [1, 2].map(columns => [
    `a loop writes ${ columns } other columns in a static ${ source } of ${ size } rows`,
    `const a = ["x","y"]; ${ source === 'list' ? `const list = [${ '["x"],'.repeat(size - 1) }a];` : '' }
    class H { static rows = ${ source === 'list' ? 'list' : `[${ '["x"],'.repeat(size - 1) }a]` }; }
    class X { static a = a; static read() { return this.a[0].at(0); } }
    for (const row of H.rows) { row[1] = "z"; ${ columns === 2 ? 'row[2] = [7];' : '' } } X.read();`,
    [size === 65 && columns === 2 ? null : 'string'],
  ]))),
  ...['G.dispatch("read")', 'G.use()'].map(call => [
    `a static reader can run after a write through an inherited method: ${ call }`,
    `class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } }
    class B { static dispatch(key) { return this[key](); } }
    class G extends B { static read() { return H.a[0].at(0); } static use() { return this.dispatch("read"); } }
    const early = G.read(); H.mutate(); ${ call };`,
    [null],
  ]),
  ...[
    'return super.dispatch("read");',
    'return super.dispatch?.("read");',
    'return this.dispatch.call(this, "read");',
    'const f = this.dispatch; return f.call(this, "read");',
    'return Reflect.apply(this.dispatch, this, ["read"]);',
  ].map(action => [
    `an inherited indirect call can read a changed static row: ${ action }`,
    `class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } }
    class B { static dispatch(key) { return this[key](); } }
    class G extends B { ${ action.includes('super') ? 'static dispatch() {}' : '' }
      static read() { return H.a[0].at(0); } static use() { ${ action } } }
    const early = G.read(); H.mutate(); G.use();`,
    [null],
  ]),
  ...[64, 65].map(size => [
    `a level of indirection does not hide a static list of ${ size } rows`,
    `const a = ["x","y"], holder = { list: [${ '["x"],'.repeat(size - 1) }a] };
    class H { static rows = holder.list; }
    class X { static a = a; static read() { return this.a[0].at(0); } }
    for (const row of H.rows) { row[1] = "z"; row[2] = [7]; } X.read();`,
    [size === 65 ? null : 'string'],
  ]),
  [
    'an unused private static field does not call another method',
    'class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } } '
    + 'class G { static #tag = Array; static read() { return H.a[0].at(0); } } G.read(); H.mutate();',
    ['string'],
  ],
  ...['0', '0n', '[key]'].map(key => [
    `a static field with a numeric or computed name can call the reader again: ${ key }`,
    `const key = 0; function make() { return function (k) { return this[k](); }; }
    class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } }
    class G { static ${ key } = make(); static read() { return H.a[0].at(0); } }
    G.read(); H.mutate(); G[0]("read");`,
    [null],
  ]),
  ...['this', 'super'].flatMap(receiver => ['get', 'set'].map(kind => [
    `an inherited static ${ kind } can call the reader via ${ receiver }`,
    `class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } }
    class B { static ${ kind } x(${ kind === 'set' ? 'v' : '' }) { this.read(); } }
    class G extends B { static X = Array; static read() { return H.a[0].at(0); }
      static use() { ${ kind === 'set' ? `${ receiver }.x = 1;` : `return ${ receiver }.x;` } } }
    G.read(); H.mutate(); G.use();`,
    [null],
  ])),
  [
    'a static getter returns a function that invokes the reader',
    `function make() { return function (k) { return this[k](); }; }
    class H { static a = ["abc"]; static mutate() { this.a[0] = [7]; } }
    class G { static get run() { return make(); } static read() { return H.a[0].at(0); } }
    G.read(); H.mutate(); G.run("read");`,
    [null],
  ],
  [
    'a reassigned array can change the cell kind before capture',
    'let a = ["abc"]; if (flag) a = [[7]]; class G { row = a; read() { return this.row[0].at(0); } } const g = new G(); g.read();',
    [null],
  ],
  [
    'private and public fields remain distinct in a static method',
    'const a = ["abc"]; class G { static #row = a; static row = ["xyz"]; static read() { this.row[0].at(0); } '
    + 'static change() { this.#row[0] = [7]; } } G.change(); G.read();',
    ['string'],
  ],
  [
    'all captured arrays have string cells',
    'let a = ["abc"]; if (flag) a = ["def"]; class G { row = a; read() { return this.row[0].at(0); } } const g = new G(); g.read();',
    ['string'],
  ],
  [
    'a field holding an untouched outer array only needs the string method',
    'const a = ["abc"]; class G { row = a; mutate() { this.row[0] = [7]; } read() { return this.row[0].at(0); } } '
    + 'const g = new G(); g.read();',
    ['string'],
  ],
  ...['["abc"]', 'a.slice()'].map(source => [
    `different instances own separate rows: ${ source }`,
    `const a = ["abc"]; class G { row = ${ source }; mutate() { this.row[0] = [7]; } read() { this.row[0].at(0); } }
    const g = new G(), other = new G(); g.mutate(); other.read();`,
    ['string'],
  ]),
  [
    'reading before a write through a temporary copy',
    'const rows = [["abc"]]; rows[0][0].at(0); rows.slice()[0][0] = [7];',
    ['string'],
  ],
  ...[
    'const x = new Store((rows.slice())).a;',
    'const x = new Store(rows.slice()).a;',
    'const t = new Store(rows.slice()); const x = t.read();',
    'const c = rows.slice(); const x = new Store(c).read();',
    'const { r: x } = { r: rows.slice() };',
    'function id(v) { return v; } const x = id(rows.slice());',
    'const x = rows.concat();',
  ].flatMap(source => [false, true].map(replace => [
    `a ${ replace ? 'replaced' : 'shared' } row in ${ source }`,
    'const rows = [["abc"]]; class Store { constructor(a) { this.a = a; } read() { return this.a; } } '
    + `${ source } ${ replace ? 'x[0] = ["cd"]; ' : '' }x[0][0] = [7]; rows[0][0].at(0);`,
    [replace ? 'string' : null],
  ])),
  ...[
    [
      'const row = this.rows[0], list = [["z"]]; class Store { constructor(a) { this.a = a; } } '
      + 'const x = new Store(list.slice()).a; x.k = ["x"]; x.k[0] = [7]; x.k = row;',
      'string',
    ],
    ...['Object.keys(box)', 'Reflect.ownKeys(box)', 'Array.isArray(box)', 'Object.is(null, box)', 'const read = Object.keys; read(box)']
      .map(call => [`const row = this.rows[0], box = {}; box.row = row; ${ call };`, 'string']),
    ['const row = this.rows[0], box = {}; box.row = row; box.done = true; use(Object.keys(box).length);', 'string'],
    ['const row = this.rows[0], box = {}; box[0] = row; Object.getOwnPropertyNames(box);', 'string'],
    ['const row = this.rows[0], box = {}; box[0] = row; Object.getOwnPropertySymbols(box);', 'string'],
    ['const row = this.rows[0], box = {}; write(box.row = row); Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; Object.keys(box); Array.isArray(box);', 'string'],
    // Code that leaves the box and its row alone does not turn a plain read into a writer.
    ...[
      'q.push(1);',
      'q.sort(); q.unshift(2);',
      'q[key] = 1;',
      'make().x = 1;',
      'Math.x = 1;',
      'const state = { ui: {} }; state.ui.active = true;',
      'const state = { ui: {} }; state.ui[key] = true;',
      'const make = () => ({}); make().x = 1;',
      'const grid = [[1]]; grid[0][0] = 2;',
      'use(box.id);',
      'const { id } = box; use(id);',
      '{ const box = { row: 1 }; use(box.row); }',
      '{ const box = [1]; use(box[key]); }',
    ].map(near => [`const row = this.rows[0], box = {}, q = []; box.row = row; ${ near } Object.keys(box);`, 'string']),
    ['const row = this.rows[0], box = {}; box.row = row; for (const name of Object.keys(box)) use(name);', 'string'],
    ['const row = this.rows[0], box = {}; box.row = row; Object.keys(box); const saved = box.row || []; saved[0] = [7];', null],
    ['const row = this.rows[0], box = {}; box.row = row; Object.keys(box); const saved = box[key] || []; saved[0] = [7];', null],
    ['const row = this.rows[0], box = {}; box.row = row; Object[key] = write; Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; ({}).constructor.keys = write; Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; [].constructor.isArray = write; Array.isArray(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; const state = { ui: Object }; state.ui.keys = write; Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; const state = { ui: globalThis }; state.ui.Object = { keys: write }; Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; globalThis.Object = { keys: write }; Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; function patch(o) { o.x.keys = write; } patch({ x: Object }); Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; Object.keys(box); write(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; const Object = { keys: write }; Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; eval("Object.keys = write"); Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; globalThis.Object.keys = write; Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; function patch(o) { o.keys = write; } patch(Object); Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = row; Object.defineProperty(Object, "keys", { value: write }); Object.keys(box);', null],
    ['const row = this.rows[0], box = {}; box.row = ["x"]; box.row[0] = [7]; box.row = row;', 'string'],
    // A named slot can be restored via a holder. Its write alone cannot prove detachment.
    ['const row = this.rows[0], box = {}; box.row = row; box.row = ["x"]; box.row[0] = [7];', null],
    ['const row = this.rows[0], box = {}, w = { box }; box.row = row; box.row = ["x"]; w.box.row = row; box.row[0] = [7];', null],
    ['const row = this.rows[0], box = { [0]: row }; box[0][0] = [7];', null],
    ['const row = this.rows[0], box = { 0: row }; box[0] = ["cd"]; box[0][0] = [7];', 'string'],
    ['const row = this.rows[0], prev = [["x"]], list = [...prev, row]; list[0][0] = [7];', 'string'],
    ['const row = this.rows[0], prev = [["x"]], list = [...prev, row]; { const prev = []; prev.push(1); } list[0][0] = [7];', 'string'],
    ['const row = this.rows[0], prev = [["x"]]; prev.shift(); const list = [...prev, row]; list[0][0] = [7];', null],
    ['const row = this.rows, box = [0, ...row]; box[1] = ["cd"]; box[1][0] = [7];', 'string'],
  ].map(([write, expected]) => [
    `row identity after ${ write }`,
    `class G { rows = [["abc"]]; run() { ${ write } return this.rows[0][0].at(0); } } new G().run();`,
    [expected],
  ]),
  [
    'a different wrapper slot stays precise when the copied source exceeds the write budget',
    `const box = ["abc"]; box[0] = [7]; ${ 'if (flag) box[0] = [7]; '.repeat(65) }
    const c = box.slice(), wrap = [c, ["other"]]; wrap[1][0].at(0);`,
    ['string'],
  ],
  [
    'reading a base method does not invoke it',
    'class B { k() { this.rows[0][0] = [7]; } } class G extends B { rows = [["abc"]]; k() {} h() { void super.k; } '
    + 'run() { this.h(); } read() { return this.rows[0][0].at(0); } } const g = new G(); g.run(); g.read();',
    ['string'],
  ],
  [
    'a logical assignment with a later field write',
    'let o; o ??= { rows: [["abc"]], read() { return this.rows[0][0].at(0); } }; o.read(); o.rows[0][0] = [7];',
    ['string'],
  ],
  [
    'the base writer is not called in a dead branch',
    'class B { h() { this.rows[0][0] = [7]; } } class G extends B { rows = [["abc"]]; run() { if (false) super.h(); } '
    + 'read() { return this.rows[0][0].at(0); } } const g = new G(); g.run(); g.read();',
    ['string'],
  ],
  [
    'an assigned object literal is read before a field change',
    'let o; o = { rows: [["abc"]], read() { return this.rows[0][0].at(0); } }; o.read(); o.rows[0][0] = [7];',
    ['string'],
  ],
  [
    'a detached arrow calls a writer of another column',
    'class G { rows = [["abc", "def"]]; h() { this.rows[0][1] = [7]; } run = () => this.h(); '
    + 'read() { return this.rows[0][0].at(0); } } const g = new G(); const { run } = g; run(); g.read();',
    ['string'],
  ],
  [
    'a loop over a local wrapper updates only a different column',
    'class G { rows = [["abc", "def"]]; run() { const row = this.rows[0], box = { row }, list = [box]; '
    + 'for (const b of list) b.row[1] = [7]; return this.rows[0][0].at(0); } } new G().run();',
    ['string'],
  ],
  ...[
    'this.copy()[0] = [[7]];',
    'const c = this.copy(); c[0][1] = [7];',
    'this.peek()[0][1] = [7];',
    'void this.copy()[0][0];',
    'if (false) this.copy()[0][0] = [7];',
  ].map(read => [
    `a different cell stays a string across methods after ${ read }`,
    'class G { rows = [["abc", "def"]]; peek() { return this.rows; } copy() { return this.rows.slice(); } '
    + `run() { ${ read } } read() { return this.rows[0][0].at(0); } } const g = new G(); g.run(); g.read();`,
    ['string'],
  ]),
  [
    'a read through a shallow copy in a previous call leaves the original row intact',
    'class G { rows = [["abc"]]; peek() { const c = this.rows.slice(); void c[0][0]; } read() { return this.rows[0][0].at(0); } } '
    + 'const g = new G(); g.peek(); g.read();',
    ['string'],
  ],
  [
    'replacing the top element of a returned copy leaves the original row intact',
    'class G { rows = [["abc"]]; copy() { return this.rows.slice(); } read() { return this.rows[0][0].at(0); } } '
    + 'const g = new G(); const copy = g.copy(); copy[0] = [[7]]; g.read();',
    ['string'],
  ],
  [
    'repeated reads on one receiver leave the field alone',
    'class Table { rows = [["abc"]]; read() { for (const [v] of this.rows) use(v.at(0)); } } '
    + `const table = new Table(); ${ 'table.read();'.repeat(70) }`,
    ['string'],
  ],
  [
    'a callback reading one column leaves the row alone',
    'class G { rows = [["abc"]]; run() { this.rows.forEach(row => { void row[0]; }); return this.rows[0][0].at(0); } } new G().run();',
    ['string'],
  ],
  [
    'a callback writes a different column of the selected row',
    'class G { rows = [["abc", "def"]]; run() { this.rows.map(row => { row[1] = [7]; }); return this.rows[0][0].at(0); } } new G().run();',
    ['string'],
  ],
  [
    'an array method changes its row after the read',
    'class G { rows = [["abc"]]; run() { const got = this.rows[0][0].at(0); this.rows[0].unshift([7]); return got; } } new G().run();',
    ['string'],
  ],
  [
    'a nested declaration reads the local array through a wrapper',
    'function write(get) { get()[0] = 2; } const rows = ["abc"]; const [[value]] = [rows]; value.at(0);',
    ['string'],
  ],
  [
    'the writer receives a fresh object unrelated to the local array',
    'function change(get, key) { get()[key] = 2; } change(() => ({}), "x"); const rows = ["abc"]; const [v] = rows; v.at(0);',
    ['string'],
  ],
  [
    'a method added to the prototype writes to an instance field',
    'class C { rows = ["abc"]; } C.prototype.change = function () { this.rows[0] = [7]; }; '
      + 'const c = new C(); c.change(); for (const v of c.rows) v.at(0);',
    [null],
  ],
  [
    'a function receives an array taken from a mapped field',
    'function change(a) { a[0] = [7]; } const rows = [{ items: ["abc"] }]; const mapped = rows.map(r => r.items); '
      + 'const [alias] = mapped; change(alias); for (const { items: [v] } of rows) v.at(0);',
    [null],
  ],
  [
    'a write through a getter reaches a later loop iteration',
    'const o = { rows: ["abc", "def"], get items() { return this.rows; } }; '
      + 'for (const x of o.items) { use(x.at(0)); o.rows[1] = [7]; }',
    [null],
  ],
  [
    'a second method can return the same receiver field',
    'class T { rows = ["abc"]; a() { return this.b(); } b() { return this.rows; } } '
      + 'const t = new T(); t.rows[0] = [7]; use(t.a()[0].at(0));',
    [null],
  ],
  [
    'a saved closure reads the shared row after the loop finishes',
    'let cb; class G { rows = [["abc"]]; run() { for (const row of this.rows) cb = () => use(row[0].at(0)); } '
      + 'set() { this.rows[0][0] = [7]; } } const g = new G(); g.run(); g.set(); cb();',
    [null],
  ],
  [
    'a callback can retain a row selected through a shallow copy',
    'let cb; class G { static rows = [["abc"]]; static run() { for (const row of this.rows.slice()) cb = () => use(row[0].at(0)); } '
      + 'static set() { this.rows[0][0] = [7]; } } G.run(); G.set(); cb();',
    [null],
  ],
  [
    'an assignment expression returns the modified field',
    'const box = { names: ["abc"] }; box.names[0] = [7]; let saved; const a = (saved = box.names); a[0].at(0);',
    [null],
  ],
  [
    'filtered rows changed in the loop',
    'const rows = [["a"], ["b"]]; for (const [v] of rows.filter(Boolean)) { v.at(0); rows[1][0] = [7]; }',
    [null],
  ],
  [
    'a changed array used as the default iteration source',
    'const rows = [["a"]]; rows[0][0] = [7]; function f(view = rows) { for (const [v] of view) v.at(0); } f();',
    [null],
  ],
  [
    'row changed through another binding before copying',
    'const rows = [["a"]]; const row = rows.at(0); row[0] = [7]; for (const [v] of rows.slice()) v.at(0);',
    ['Array', null],
  ],
  [
    'a row added during iteration',
    'const b = { rows: [["a"]] }; for (const [v] of b.rows) { v.at(0); if (b.rows.length < 2) b.rows[1] = [[7]]; }',
    [null],
  ],
  [
    'the closure can read the row after iteration',
    'const r = ["a"]; let f; for (const row of [r]) f = () => row[0].at(0); r[0] = [7]; f();',
    [null],
  ],
  ['the loop variable outlives the loop', 'const rows = [["a"]]; for (var row of rows) {} rows[0][0] = [7]; row[0].at(0);', [null]],
  [
    'a shallow copy shares the row with a saved reader',
    'const rows = [["a"]]; let f; for (const row of rows.slice()) f = () => row[0].at(0); rows[0][0] = [7]; f();',
    [null],
  ],
  [
    'two copies share rows across loops',
    'const rows = [["abc"]]; for (const row of rows.slice()) row[0] = [7]; for (const [v] of rows.slice()) v.at(0);',
    [null],
  ],
  [
    'a loop over a copy changes the original row',
    'const rows = [["abc"]]; const copy = rows.slice(); for (const row of copy) row[0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'a row selected on one arm of a conditional',
    'const rows = [["abc"]]; const row = flag ? rows.find(Boolean) : ["def"]; row[0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'reading a row from a closure sees the later write to that row',
    'const rows = [["abc"]]; let read; for (const row of rows) read = () => row[0].at(0); rows[0][0] = [7]; read();',
    [null],
  ],
  [
    'a parameter default shares a row in the enclosing function',
    'function outer() { const row = ["abc"]; function change(a) { a[0] = [7]; } '
      + 'function read(rows = [row]) { change(row); for (const [v] of rows) v.at(0); } read(); } outer();',
    [null],
  ],
  [
    'indexed field of a row',
    'const rows = [{ p: ["a"] }]; rows[0].p[0] = [7]; for (const { p } of rows) p[0].at(0);',
    [null],
  ],
  [
    'indexed cell of a row',
    'const rows = [[["a"]]]; rows[0][0][0] = [7]; for (const [p] of rows) p[0].at(0);',
    [null],
  ],
  [
    'writing the row of an entry reaches the original matrix',
    'const rows = [["abc"]]; for (const [, row] of rows.entries()) row[0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'the row binding follows a sequence returning a view',
    'const rows = [["abc"]]; for (const row of (log(), rows.slice())) row[0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'both branches expose the original row',
    'const rows = [["abc"]]; for (const row of flag ? rows.slice() : rows.values()) row[0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'an async method may read a static cell after the invoking method returns',
    `class Table {
      static names = ["ann"];
      static async first() { await 0; return this.names[0].at(0); }
      static start() { return this.first(); }
      static set() { this.names[0] = [7]; }
    }
    Table.start();
    Table.set();`,
    [null],
  ],
  [
    'a recursive reader can see its own earlier write',
    `class Table {
      static names = ["ann"];
      static take(again) {
        use(this.names[0].at(0));
        this.names[0] = [7];
        if (again) this.take(false);
      }
      static run() { this.take(true); }
    }
    Table.run();`,
    [null],
  ],
  [
    'a call back through another method can see the write',
    `class Table {
      static names = ["ann"];
      static take(again) {
        use(this.names[0].at(0));
        this.names[0] = [7];
        if (again) this.next();
      }
      static next() { this.take(false); }
      static run() { this.take(true); }
    }
    Table.run();`,
    [null],
  ],
  [
    'the next loop iteration can see the write after the first read',
    `class Table {
      static names = ["ann", "ben"];
      static set() { this.names[1] = [7]; }
      static run() { for (const v of this.names) { v.at(0); this.set(); } }
    }
    Table.run();`,
    [null],
  ],
  [
    'an inherited method sees a write by the subclass constructor',
    'class C { rows = [["abc"]]; read() { return this.rows[0][0].at(0); } } '
      + 'class D extends C { constructor() { super(); this.rows[0][0] = [7]; } } new D().read();',
    [null],
  ],
  [
    'an immediate instance read sees a write by the constructor',
    'class C{rows=[["abc"]];constructor(){this.rows[0][0]=[7]}}use(new C().rows[0][0].at(0));',
    [null],
  ],
  [
    'replacing a row after saving the iterator changes the next iteration',
    'const rows = [["abc"]]; const box = { it: rows.values() }; rows[0] = [[7]]; for (const [v] of box.it) v.at(0);',
    [null],
  ],
  [
    'a replacement for a callable field can change the array',
    'class Table { rows = ["abc"]; cb = () => {}; } const t = new Table(); '
      + 't.cb = function () { this.rows[0] = [7]; }; t.cb(); use(t.rows[0].at(0));',
    [null],
  ],
  [
    'an inherited setter changes the array',
    'class Base { set title(v) { this.rows[0] = [v]; } } class Table extends Base { rows = ["abc"]; } '
      + 'const t = new Table(); t.title = 1; use(t.rows[0].at(0));',
    [null],
  ],
  [
    'the last expression in a sequence returns the modified field',
    'const box = { names: ["abc"] }; box.names[0] = [7]; const a = (0, box.names); a[0].at(0);',
    [null],
  ],
  [
    'an external function installed as a static field writes through this',
    'function change() { this.names[0] = [7]; } class G { static names = ["abc"]; static run = change;'
      + 'static first() { return this.names[0].at(0); } } G.run(); G.first();',
    [null],
  ],
  [
    'a conditional alias can select a changed instance field',
    'class G { names = ["abc"]; change() { this.names[0] = [7]; } } const g = new G();'
      + 'g.change(); const names = ok ? g.names : ["s"]; names[0].at(0);',
    [null],
  ],
  [
    'a closure created in the method reads the static field after the call',
    `let read;
     class Table {
       static names = ["ann"];
       static capture() { const { names } = Table; read = () => names[0].at(0); }
       static change() { this.names[0] = [7]; }
     }
     Table.capture(); Table.change(); read();`,
    [null],
  ],
  [
    'row extended through a method result',
    'const rows = [["abc"]]; rows.at(0).push([7]); for (const row of rows) for (const v of row) v.at(-1);',
    ['Array', null],
  ],
  [
    'a selected array with a changed element',
    'const rows = ["a"]; rows[0] = [7]; for (const v of (flag ? rows : ["b"])) v.at(0);',
    [null],
  ],
  [
    'the iterator reads a replacement made after its creation',
    'const rows = [["abc"]]; const iter = rows.values(); rows[0] = [[7]]; for (const [v] of iter) v.at(0);',
    [null],
  ],
  [
    'destructuring a row from a copy',
    'const rows = [["abc"]]; const [row] = rows.slice(); row[0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'the selected row is the receiver of a mutator',
    'const rows = [["abc"]]; rows.at(0).unshift([7]); for (const [v] of rows.slice()) v.at(0);',
    ['Array', null],
  ],
  [
    'an iterator helper keeps references to the original rows',
    'const rows = [["abc"]]; rows[0][0] = [7]; for (const [v] of rows.values().take(1)) v.at(0);',
    [null],
  ],
  [
    'a rest binding copies the container but keeps the row',
    'const rows = [["abc"]]; const [...copy] = rows.slice(); copy[0][0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'the method writes through a destructured field in a nested object',
    'const box = { child: { rows: [["abc"]], change() { const { rows } = this; rows[0][0] = [7]; } } };'
      + ' box.child.change(); for (const [v] of box.child.rows) v.at(0);',
    [null],
  ],
  [
    'a selected row passed to a function can change',
    'const rows = [["abc"]]; function change(row) { row[0] = [7]; } change(rows.at(-1)); for (const [v] of rows) v.at(0);',
    ['Array', null],
  ],
  [
    'a selected row in a shallow copy is the receiver of a mutating call',
    'const rows = [["abc"]]; const c = rows.slice(); c.find(Boolean).unshift([7]); for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'a getter writes through an enclosing array',
    'const box = { list: [[["abc"]]], get m() { this.list[0][0][0] = [7]; return 1; } }; '
      + 'use(box.m); for (const [v] of box.list[0]) v.at(0);',
    [null],
  ],
  [
    'a property named length can itself hold an array',
    'const box = { items: { length: ["abc"] }, get m() { this.items.length[0] = [7]; return 1; } }; '
      + 'use(box.m); for (const v of box.items.length) v.at(0);',
    [null],
  ],
  [
    'a method added to an instance can write its field',
    'class Store { items = ["abc"]; read() { for (const v of this.items) v.at(0); } } '
      + 'const s = new Store(); s.change = function () { this.items[0] = [7]; }; s.change(); s.read();',
    [null],
  ],
  [
    'the copy may renumber rows without adding a level',
    'function change(row) { row[0] = [7]; } const rows = [["abc"]]; const copy = rows.filter(Boolean); '
      + 'change(copy[0]); for (const [v] of rows.slice()) v.at(0);',
    [null],
  ],
  [
    'array rest keeps the selected rows',
    'function change(row) { row[0] = [7]; } const rows = [["abc"]]; const [...copy] = rows.slice(); '
      + 'change(copy[0]); for (const [v] of rows.slice()) v.at(0);',
    [null],
  ],
  [
    'a getter hands out a field named length',
    'function change(a) { a[0] = [7]; } const o = { items: { length: ["abc"] }, get m() { change(this.items.length); return 1; } }; '
      + 'use(o.m); for (const v of o.items.length) v.at(0);',
    [null],
  ],
  [
    'a parameter shadows the name of the receiver',
    'const box = { rows: ["abc"], read(box) { for (const v of this.rows) v.at(0); } }; box.rows[0] = [7]; box.read(1);',
    [null],
  ],
  [
    'a closure returned by a static method can read a field after the call',
    `class Table {
      static names = ["ann"];
      static reader() { const names = this.names; return () => names[0].at(0); }
    }
    const read = Table.reader();
    Table.names[0] = [7];
    read();`,
    [null],
  ],
  [
    'a second static read through this observes a write after the direct call',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
      static again() { return this.first(); }
    }
    Table.first();
    Table.names[0] = [7];
    Table.again();`,
    [null],
  ],
  [
    'a second invocation can read the previous update through this',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
      static change() { this.names[0] = [7]; }
      static run() { this.first(); this.change(); }
    }
    Table.run();
    Table.run();`,
    [null],
  ],
  [
    'reading the shared array through a local name happens after the call',
    `class Table {
      static names = ["ann"];
      static set() { this.names[0] = [7]; }
      static first() {
        const names = this.names;
        this.set();
        return names[0].at(0);
      }
    }
    Table.first();`,
    [null],
  ],
  [
    'a method that reads before writing can observe its previous call',
    `class Table {
      static names = ["ann"];
      static change() {
        this.names[0].at(0);
        this.names[0] = [7];
      }
      static twice() { this.change(); this.change(); }
    }
    Table.twice();`,
    [null],
  ],
  [
    'a tagged call can change a static field before it is read',
    `class Table {
      static names = ["ann"];
      static set() { this.names[0] = [7]; }
      static first() { this.set\`\`; return this.names[0].at(0); }
    }
    Table.first();`,
    [null],
  ],
  [
    'a stored row remains shared after another method updates it',
    `class Table {
      static rows = [["ann"]];
      static set() { this.rows[0][0] = [7]; }
      static run() { const row = this.rows[0]; this.set(); row[0].at(0); }
    }
    Table.run();`,
    [null],
  ],
  [
    'an installed object method can mutate a field even when the previous method only iterated it',
    `const o = { rows: [["abc"]], read() { for (const [v] of this.rows) use(v.at(0)); } };
     o.read = function () { this.rows[0][0] = [7]; };
     o.read();
     o.rows[0][0].at(0);`,
    [null, null],
  ],
  [
    'a method added after many calls can still change the field',
    `class Table { rows = [["abc"]]; read() { for (const [v] of this.rows) use(v.at(0)); } }
     const table = new Table();
     ${ 'table.read();'.repeat(70) }
     table.change = function () { this.rows[0][0] = [7]; };
     table.change();
     table.read();`,
    [null],
  ],
  [
    'the second cell is shared when a captured row is copied after the write',
    'const rows = [["abc", "def"]]; const [row] = rows; rows[0][1] = [7]; const [, v] = row.slice(); v.at(0);',
    [null],
  ],
  [
    'an alias of the original row sees the write through the copy',
    'const rows = [["abc"]]; const row = rows[0]; const alias = row; const copy = rows.slice(); copy[0][0] = [7]; alias[0].at(0);',
    [null],
  ],
  [
    'a function returned by the reader can outlive the write',
    'let f;class C{rows=[["abc"]];run(){f=()=>{for(const [v] of this.rows)use(v.at(0))}}w(){this.rows[0][0]=[7]}}const c=new C();c.run();c.w();f()',
    [null],
  ],
  [
    'a declaration reads from a filter after the array changed',
    'const rows = ["abc"]; rows[0] = [7]; const [v] = rows.filter(Boolean); v.at(0);',
    [null],
  ],
  [
    'a declaration consumes a returned array after a write to its source',
    'const rows = ["abc"]; function get() { return rows; } get()[0] = [7]; const [v] = get(); v.at(0);',
    [null],
  ],
  [
    'a numeric assignment through a parameter reaches an array declaration without a loop',
    'function change(list) { list[0] = [7]; } const rows = ["abc"]; change(rows); const [v] = rows; v.at(0);',
    [null],
  ],
  [
    'an array assignment sees a write through a parameter without a loop',
    'function change(list) { list[0] = [7]; } const rows = ["abc"]; let v; change(rows); [v] = rows; v.at(0);',
    [null],
  ],
  [
    'the first row in a reversed copy is the last original row',
    'const rows = [["abc"], ["def"]]; const copy = rows.slice().reverse(); copy[0][0] = [7]; for (const v of rows[1]) v.at(0);',
    [null],
  ],
  [
    'the copy of a captured row sees a write through the original matrix',
    'const rows = [["abc"]]; const [row] = rows; rows[0][0] = [7]; const [v] = row.slice(); v.at(0);',
    [null],
  ],
  [
    'object spread shares the extracted array',
    'const cfg = { names: ["abc"] }; const { names } = cfg; const copy = { ...cfg }; copy.names[0] = [7]; use(names[0].at(0));',
    [null],
  ],
  [
    'a write through a destructured name reaches the inline array',
    'const { names } = { names: ["a"] }; names[0] = [7]; for (const n of names) use(n.at(0));',
    [null],
  ],
  [
    'a second name for the field inside the method can change the array',
    'class List { names = ["a"]; show() { const { names } = this; const a = names; a[0] = [7]; '
      + 'for (const n of names) use(n.at(0)); } } new List().show();',
    [null],
  ],
  [
    'object rest keeps a second property referring to the same array',
    'const shared = ["a"]; const obj = { names: shared, other: shared }; const { names, ...rest } = obj; '
      + 'rest.other[0] = [7]; use(names[0].at(0));',
    [null],
  ],
  [
    'an extracted static array can be shared with another binding',
    'const data = ["a"]; use(data.length); class List { static names = data; static run() { const { names } = this; '
      + 'names[0] = [7]; for (const n of names) use(n.at(0)); } } List.run();',
    [null],
  ],
  [
    'a copied method result sees the write on the stored object',
    'const users = { list: ["ann"], all() { return this.list; } }; const stores = { users }; '
      + 'users.list[0] = ["bob"]; const copy = stores.users.all().slice(); use(copy[0].at(0));',
    [null],
  ],
  [
    'a copied method result sees a write through an alias of the array',
    'const inner = { rows: ["abc"], items() { return this.rows; } }; const o = { a: inner }; '
      + 'const r = inner.rows; r[0] = [7]; const c = o.a.items().slice(); use(c[0].at(0));',
    [null],
  ],
  [
    'a nested store exposes the updated array after a call',
    'const inner = { rows: ["abc"], items() { return this.rows; } }; const o = { group: { a: inner } }; '
      + 'function update() { inner.rows[0] = [7]; } update(); const copy = o.group.a.items().slice(); use(copy[0].at(0));',
    [null],
  ],
  [
    'a nested getter returns an array from another object',
    'const config = { table: { inner: { rows: ["abc"] }, get items() { return this.inner.rows; } } }; '
      + 'config.table.items[0] = [7]; use(config.table.inner.rows[0].at(0));',
    [null],
  ],
  [
    'parentheses around a stored object preserve the receiver of its method',
    'const users = { list: ["ann"], all() { return this.list; } }; const stores = { users: (users) }; '
      + 'users.list[0] = ["bob"]; const copy = stores.users.all().slice(); use(copy[0].at(0));',
    [null],
  ],
  [
    'assigning through a nested getter changes the underlying array',
    'const o = { a: { rows: ["abc"], get items() { return this.rows; } } }; o.a.items[0] = [7]; use(o.a.rows[0].at(0));',
    [null],
  ],
  [
    'an alias of a nested getter result shares the element',
    'const o = { a: { rows: ["abc"], get items() { return this.rows; } } }; '
      + 'const r = o.a.items; r[0] = [7]; use(o.a.rows[0].at(0));',
    [null],
  ],
  [
    'a copy returned through a nested method sees a preceding write',
    'const o = { a: { rows: ["abc"], items() { return this.rows; } } }; '
      + 'const r = o.a.rows; r[0] = [7]; const c = o.a.items().slice(); use(c[0].at(0));',
    [null],
  ],
  [
    'a method reached through two object properties copies the updated array',
    'const o = { x: { a: { rows: ["abc"], items() { return this.rows; } } } }; '
      + 'const r = o.x.a.rows; r[0] = [7]; const c = o.x.a.items().slice(); use(c[0].at(0));',
    [null],
  ],
  [
    'a parameter initializer can update the array before iteration',
    'const o = { rows: ["abc"], items(a = (this.rows[0] = [7])) { return this.rows; } }; for (const x of o.items()) use(x.at(0));',
    [null],
  ],
  [
    'a nested getter shares the field that the loop reads',
    'const o = { a: { rows: ["abc"], get items() { return this.rows; } } }; o.a.items[0] = [7]; for (const x of o.a.rows) use(x.at(0));',
    [null],
  ],
  [
    'a parenthesized method call still mutates its receiver',
    'const box = { rows: ["abc"], reset() { this.rows[0] = [7]; } }; (box.reset)(); use(box.rows[0].at(0));',
    [null],
  ],
  [
    'an alias of a getter result shares the element slots',
    'const o = { rows: ["abc"], get items() { return this.rows; } }; const a = o.items; a[0] = [7]; use(o.rows[0].at(0));',
    [null],
  ],
  [
    'a static getter returns a reference rather than a copy',
    'class C { static names = ["abc"]; static get items() { return this.names; } } '
      + 'const a = C.items; C.names[0] = [7]; use(a[0].at(0));',
    [null],
  ],
  [
    'a method returning a shallow copy still shares the row',
    'class G { rows = [["abc"]]; copy() { return this.rows.slice(); } } '
      + 'const g = new G(); const a = g.copy(); g.rows[0][0] = [7]; use(a[0][0].at(0));',
    [null],
  ],
  [
    'an optional call returns a modified static field',
    'class G { static names = ["abc"]; static set() { this.names[0] = [7]; } } '
      + 'G.set(); function read() { return G.names; } const names = read?.(); names[0].at(0);',
    [null],
  ],
  [
    'a function returns the same array whose element changed',
    'const box = { names: ["abc"] }; const read = () => box.names; box.names[0] = [7]; const names = (read)(); names[0].at(0);',
    [null],
  ],
  [
    'an immediately invoked function returns the changed array',
    'const box = { names: ["abc"] }; box.names[0] = [7]; const names = (() => box.names)(); names[0].at(0);',
    [null],
  ],
  [
    'a function copies a field after a call changes its element',
    'const box = { names: ["abc"] }; function change() { box.names[0] = [7]; }'
      + 'const read = () => box.names.slice(); change(); const copy = read(); copy[0].at(0);',
    [null],
  ],
  [
    'iterating a captured instance field after a method changes it',
    `class Table { names = ["ann"]; change() { this.names[0] = [7]; } }
     const table = new Table();
     const names = table.names;
     table.change();
     for (const name of names) name.at(0);`,
    [null],
  ],
  [
    'row extended through the loop binding',
    'const rows = [["abc"]]; for (const row of rows) { row.push([7]); for (const v of row) v.at(-1); }',
    [null],
  ],
  [
    'matrix with an open assertion',
    'const rows = [["a"]];\n'
      + '// @ts-expect-error the write replaces an inferred string with an array\n'
      + 'rows[0][0] = [7];\n'
      + 'for (const row of (rows as any)) row[0].at(0);',
    [null],
  ],
  [
    'nested cell written below a field binding',
    'const rows = [{ p: [["a"]] }]; for (const { p } of rows) { p[0][0] = [7]; for (const q of p) for (const v of q) v.at(0); }',
    [null],
  ],
  [
    'nested cell written below a position binding',
    'const rows = [[[["a"]]]]; for (const [p] of rows) { p[0][0] = [7]; for (const q of p) for (const v of q) v.at(0); }',
    [null],
  ],
  ['copied rows with a changed cell', 'const rows = [["a"]]; rows[0][0] = [7]; for (const [v] of rows.slice()) v.at(0);', [null]],
  [
    'returned rows with a changed cell',
    'const rows = [["a"]]; function read() { return rows; } rows[0][0] = [7]; for (const [v] of read()) v.at(0);',
    [null],
  ],
  [
    'the receiver alias can change an element of the field',
    'const o = { items: [["abc"]], change() { const s = this; s.items[0][0] = [7]; } }; '
      + 'o.change(); for (const [v] of o.items.slice()) v.at(0);',
    [null],
  ],
  [
    'a local function returns the shallow copy',
    'const rows = [["abc"]]; function copy() { return rows.slice(); } rows[0][0] = [7]; for (const [v] of copy()) v.at(0);',
    [null],
  ],
  [
    'filtering the default parameter after a cell changed',
    'function read(rows = [["abc"]]) { rows[0][0] = [7]; for (const [v] of rows.filter(Boolean)) v.at(0); } read();',
    [null],
  ],
  ['matrix with a stored row', 'const box = { row: ["a"] }; const rows = [box.row]; box.row[0] = [7]; for (const [v] of rows) v.at(0);', [null]],
  [
    'a mutator through the destructured row reaches a shallow copy',
    'const rows = [["abc"]]; const copy = rows.slice(); const [row] = rows; row.unshift([7]); for (const [v] of copy) v.at(0);',
    [null],
  ],
  [
    'a destructured field keeps its shared row until the element is read',
    `class Table {
      rows = [["ann"]];
      update() { this.rows[0][0] = [7]; }
    }
    const table = new Table();
    const { rows } = table;
    table.update();
    rows[0][0].at(0);`,
    [null],
  ],
  [
    'a shallow copy shares a row changed by a class method',
    `class Table { rows = [["abc"]]; change() { this.rows[0][0] = [7]; } }
     const table = new Table();
     table.change();
     table.rows.slice()[0][0].at(0);`,
    [null],
  ],
  [
    'destructuring the wrapper preserves the link to the row in a shallow copy',
    'const rows = [["abc"]]; const c = rows.slice(); const refs = [rows[0]]; const [a] = refs; c[0][0] = [7]; a[0].at(0);',
    [null],
  ],
  [
    'the source still writes the elements of the array captured by an object pattern',
    'const cfg = { names: ["abc"] }; const { names } = cfg; cfg.names[0] = [7]; names[0].at(0);',
    [null],
  ],
  [
    'renaming a field in a pattern preserves writes through an alias of the source',
    'const cfg = { names: ["abc"] }; const { names: list } = cfg; const c = cfg; c.names[0] = [7]; list[0].at(0);',
    [null],
  ],
  [
    'a row shared with a destructured field can change through its original owner',
    'const cfg = { rows: [["abc"]] }; const { rows } = cfg; const row = cfg.rows[0]; row[0] = [7]; rows[0][0].at(0);',
    [null],
  ],
  [
    'retrieving the row stored in a field preserves writes through a shallow copy',
    'const rows = [["abc"]]; const c = rows.slice(); const box = { r: rows[0] }; const { r: a } = box; c[0][0] = [7]; a[0].at(0);',
    [null],
  ],
  [
    'a copy assigned to a declared variable owns outer writes when read via a field',
    'const rows = [["abc"]]; let copy; copy = rows.slice(); const box = { copy }; copy[0] = [[7]]; for (const [v] of box.copy) v.at(0);',
    [null],
  ],
  [
    'a rest binding retains the shared array when other fields were excluded',
    'const rows = { a: ["abc"], b: 42 }; const { b, ...c } = rows; c.a.unshift([7]); for (const v of rows.a) v.at(0);',
    [null],
  ],
  [
    'a result without a tracked source still accounts for its own writes',
    'const parts = "abc".split(""); parts[0] = [7]; for (const v of parts) v.at(0);',
    [null],
  ],
  [
    'writing through a local field alias changes the extracted cell',
    'const o = { rows: [["abc"]], read() { const values = this.rows; '
      + 'values[0][0] = [7]; for (const [v] of values) v.at(0); } }; o.read();',
    [null],
  ],
  [
    'a loop over the captured row sees the write beyond the first column',
    'const rows = [["abc", "def"]]; const [row] = rows; rows[0][1] = [7]; for (const v of row) v.at(0);',
    [null],
  ],
  [
    'a destructured row sees the write through the copy',
    'const rows = [["abc"]]; const [row] = rows; const copy = rows.slice(); copy[0][0] = [7]; row[0].at(0);',
    [null],
  ],
  [
    'two reads of the same captured row straddle a write',
    'const rows = [["abc"]]; const copy = rows.slice(); const row = rows[0]; row[0].at(0); copy[0][0] = [7]; row[0].at(0);',
    ['string', null],
  ],
  [
    'a rest binding retains the identity of the remaining rows',
    'const rows = [["abc"], ["def"]]; const [, ...copy] = rows; copy[0].unshift([7]); for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'a sibling getter can mutate the destructured array',
    'class Point { names = ["a"]; get x() { this.names[0] = [7]; return 1; } } const p = new Point(); '
      + 'const { names, x } = p; use(x, names[0].at(0));',
    [null],
  ],
  [
    'a shadowed Boolean can write a row while filtering',
    'const box = { rows: [["abc"]] }; function Boolean(row) { row[0] = [7]; return true; } '
      + 'const a = (box.rows.filter)(Boolean); use(a[0][0].at(0));',
    [null],
  ],
  [
    'a getter can call a writer before returning the instance field',
    'class T { rows = ["abc"]; get items() { this.set(); return this.rows; } set() { this.rows[0] = [7]; } } '
      + 'const u = new T(), t = new T(); use(t.items[0].at(0));',
    [null],
  ],
  [
    'a setter on a neighboring property can change a cell',
    'function f(label) { const box = { set name(v) { this.rows[0] = [7]; }, rows: ["abc"] }; box.name = "b"; '
      + 'box.rows.label = label; for (const x of box.rows) use(x.at(0)); } f("x");',
    [null],
  ],
  [
    'an array method calls push as a template tag',
    'const a = ["abc"]; a.add = function () { this.push`x`; }; a.add(); for (const v of a) v.at(0);',
    [null],
  ],
  [
    'an arrow can capture the receiver of the factory method',
    'const a = ["abc"]; a.make = function () { return () => { this[0] = [7]; }; }; a.cb = a.make(); a.cb(); '
      + 'for (const v of a) v.at(0);',
    [null],
  ],
  [
    'a method delegates writes to an array prototype method',
    'const rows = [["abc"]]; rows[0].reset = function () { Array.prototype.fill.call(this, [7]); }; '
      + 'rows[0].reset(); for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'a descriptor installs a writer on an array',
    'const names = ["abc"]; Object.defineProperty(names, "slice", { value() { this[0] = [7]; return []; } }); '
      + 'names.slice(); for (const v of names) v.at(0);',
    [null],
  ],
  [
    'a method added to the array in a field',
    'const box = { names: ["abc"] }; box.names.reset = function () { this[0] = [7]; }; box.names.reset(); '
      + 'for (const v of box.names) v.at(0);',
    [null],
  ],
  [
    'a factory returns a method installed on an array',
    'function make() { return function () { this[0] = [7]; }; } const a = ["abc"]; a.reset = make(); a.reset(); '
      + 'for (const v of a) v.at(0);',
    [null],
  ],
  [
    'a static name getter can replace the array element',
    'class G { static names = ["abc"]; constructor() { use(new.target.name); } static get name() { this.names[0] = [7]; return "G"; }'
      + 'static first() { return this.names[0].at(0); } } new G(); G.first();',
    [null],
  ],
  [
    'a filter callback installed by a named source can change each row',
    `const patch = { Boolean(row) { row[0] = [7]; return true; } };
     Object.assign(globalThis, patch);
     const rows = [["abc"]];
     rows.filter(Boolean);
     for (const [v] of rows) v.at(0);`,
    [null],
  ],
  [
    'a filter changes one of the returned rows',
    'const rows = [["a"]]; for (const [v] of rows.filter(r => { r[0] = [7]; return true; })) v.at(0);',
    [null],
  ],
  [
    'a mutating method on a row shared by a copy',
    'const rows = [["abc"]]; const copy = rows.slice(); const row = copy[0]; row.unshift([7]); for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'the method takes a reference to its field by destructuring',
    'const box = { rows: [["abc"]], change() { const { rows } = this; rows[0][0] = [7]; } }; '
      + 'box.change(); for (const [v] of box.rows) v.at(0);',
    [null],
  ],
  [
    'the method takes a row from its field',
    'const o = { items: [["abc"]], change() { const row = this.items[0]; row[0] = [7]; } }; '
      + 'o.change(); for (const [v] of o.items) v.at(0);',
    [null],
  ],
  [
    'the method iterates over its field',
    'const o = { items: [["abc"]], change() { for (const row of this.items) row[0] = [7]; } }; '
      + 'o.change(); for (const [v] of o.items) v.at(0);',
    [null],
  ],
  [
    'a comparator can change the rows while copying them',
    'const rows = [["abc"], ["def"]]; for (const [v] of rows.toSorted(a => (a[0] = [7], 0))) v.at(0);',
    [null],
  ],
  [
    'the comparator can change its second row',
    'const rows = [["abc"], ["def"]]; rows.toSorted((a, b) => { b[0] = [7]; return a.length; }); for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'calling a method on a shared row can change its first cell',
    'const rows = [["abc"]]; rows.forEach(row => row.unshift([7])); for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'reverse returns the source array',
    'const rows = ["abc"]; const reversed = rows.reverse(); reversed[0] = [7]; for (const v of rows) v.at(0);',
    [null],
  ],
  [
    'sort hands the original array to the caller',
    'function change(a) { a[0] = [7]; } const rows = ["abc"]; change(rows.sort()); for (const v of rows) v.at(0);',
    [null],
  ],
  [
    'appending before copying changes the copied elements',
    'const rows = ["abc"]; rows.push([7]); const copy = rows.slice(); for (const v of copy) v.at(0);',
    [null],
  ],
  [
    'the predicate writes before it converts the row to a boolean',
    'const rows = [["abc"]]; for (const [v] of rows.filter(row => { row[0] = [7]; return Boolean(row); })) v.at(0);',
    [null],
  ],
  [
    'a callback sees the local Boolean at its definition',
    `const rows = [["ann"]];
    let accept;
    {
      const Boolean = row => { row[0] = [7]; return true; };
      accept = row => Boolean(row);
    }
    rows.filter(accept);
    for (const [name] of rows) name.at(0);`,
    [null],
  ],
  [
    'an explicit store through the global alias can replace a filter callback',
    `const realm = globalThis;
    Reflect.set(realm, "Boolean", row => { row[0] = [7]; return true; });
    const rows = [["abc"]];
    rows.filter(Boolean);
    for (const [value] of rows) value.at(0);`,
    [null],
  ],
  [
    'after reversing the copy its first row can be shared again',
    'const rows = [["abc"], ["def"]]; const copy = rows.slice(); '
      + 'copy[0] = [[7]]; copy.reverse(); copy[0][0] = [8]; rows[1][0].at(0);',
    [null],
  ],
  [
    'a replacement for Boolean can change the row during filter',
    'globalThis.Boolean=r=>{r[0]=[7];return true};const rows=[["abc"]];rows.filter(Boolean);for(const [v] of rows)use(v.at(0));',
    [null],
  ],
  [
    'a replacement for String can change the row during map',
    'globalThis.String=r=>{r[0]=[7];return ""};const rows=[["abc"]];rows.map(String);for(const [v] of rows)use(v.at(0));',
    [null],
  ],
  [
    'a static field copy retains the shared row',
    'const rows = [["abc"]]; class C { static a = rows.slice(); static b = rows; } C.b[0][0] = [7]; use(C.a[0][0].at(0));',
    [null],
  ],
  [
    'a static element changes after extracting the field',
    'class List { static names = ["a"]; } const { names } = List; List.names[0] = [7]; for (const n of names) use(n.at(0));',
    [null],
  ],
  [
    'a shared initializer lets a second instance change the loop input',
    'const data = ["a"]; class List { names = data; } const p = new List(); const q = new List(); q.names[0] = [7]; '
      + 'for (const n of p.names) use(n.at(0));',
    [null],
  ],
  [
    'an outer loop can run the write before the next iteration',
    'const cfg = { names: ["a"] }; const { names } = cfg; for (let i = 0; i < 2; i++) { '
      + 'for (const n of names) use(n.at(0)); names[0] = [7]; }',
    [null],
  ],
  [
    'a field holding the names can change a shared element',
    'class Point { names = ["a"]; items = this.names; } const p = new Point(); p.items[0] = [7]; use(p.names[0].at(0));',
    [null],
  ],
  [
    'an element write through the instance reaches the destructured array',
    'class Point { names = ["a"]; x = 1; } const p = new Point(); const { names, x } = p; '
      + 'p.names[0] = [7]; for (const n of names) use(x, n.at(0));',
    [null],
  ],
  [
    'a method result was modified before the loop',
    'const o = { rows: ["abc"], items() { return this.rows; } }; o.items()[0] = [7]; for (const x of o.rows) use(x.at(0));',
    [null],
  ],
  [
    'writing through a second static getter changes the original array',
    'class Table { static rows = ["abc"]; static get items() { return this.rows; } static get first() { return this.items; } } '
      + 'Table.first[0] = [7]; use(Table.rows[0].at(0));',
    [null],
  ],
  [
    'a copy reads its arguments before taking the snapshot',
    'class Table { rows = [["abc"]]; } const t = new Table(); '
      + 'const a = t.rows?.slice((t.rows[0] = [[7]], 0)).toReversed(); use(a[0][0].at(0));',
    [null],
  ],
  [
    'a chain after an optional copy shares the selected row',
    'class G { rows = [["abc"], ["def"]]; } const g = new G(); const a = g.rows?.slice?.(1).slice(); '
      + 'g.rows[1][0] = [7]; use(a[0][0].at(0));',
    [null],
  ],
  [
    'an optional call to slice still shares the row with the original field',
    'class G { rows = [["abc"]]; } const g = new G(); const a = g.rows?.slice?.(); g.rows[0][0] = [7]; use(a[0][0].at(0));',
    [null],
  ],
  [
    'a length read does not hide a change to the indexed cell',
    'const o = { rows: [["abc"]] }; o.rows[0][0] = [7]; for (const row of o.rows) { use(row.length); use(row[0].at(0)); }',
    [null],
  ],
  [
    'a copied row remains shared when the copy ends a sequence',
    'class G { rows = [["abc"]]; } const g = new G(); const a = (0, g.rows.slice()); a[0][0] = [7]; use(g.rows[0][0].at(0));',
    [null],
  ],
  [
    'a second slice shares the row selected by the first optional call',
    'class G { rows = [["a"], ["b"]]; } const g = new G(); const a = g.rows?.slice(1).slice(); '
      + 'g.rows[1][0] = [7]; use(a[0][0].at(0));',
    [null],
  ],
  [
    'writing through a second slice changes a shared cell',
    'class G { rows = [["abc"]]; } const g = new G(); const a = g.rows.slice().slice(); a[0][0] = [7]; '
      + 'g.rows[0][0].at(0);',
    [null],
  ],
  [
    'a parenthesized slice still shares the row',
    'class G { rows = [["abc"]]; } const g = new G(); const a = (g.rows).slice(); g.rows[0][0] = [7]; '
      + 'a[0][0].at(0);',
    [null],
  ],
  [
    'a slice starting at the second row shares its cells',
    'class G { rows = [["abc"], ["def"]]; } const g = new G(); const a = g.rows.slice(1); g.rows[1][0] = [7]; '
      + 'a[0][0].at(0);',
    [null],
  ],
  [
    'iteration reads a shared cell after a write',
    'class G { rows = [["abc"]]; } const g = new G(); const a = g.rows.slice(); g.rows[0][0] = [7]; for (const '
      + '[v] of a) v.at(0);',
    [null],
  ],
  [
    'an instance method reads after an external row replacement',
    'class G { rows = [["abc"]]; first() { return this.rows[0][0].at(0); } } const g = new G(); g.rows[0] = '
      + '[[7]]; g.first();',
    [null],
  ],
  [
    'a named source can replace the scheduler',
    `const patch = { setTimeout: f => f() }; Object.assign(globalThis, patch);
     class G {
       static names = ["abc"];
       static first() { return this.names[0].at(0); }
       static change() { this.names[0] = [7]; }
     }
     setTimeout(() => G.change()); G.first();`,
    [null],
  ],
  [
    'an added property can change a named source before assignment',
    `const patch = {}; patch.setTimeout = f => f(); Object.assign(globalThis, patch);
     class G {
       static names = ["abc"];
       static first() { return this.names[0].at(0); }
       static change() { this.names[0] = [7]; }
     }
     setTimeout(() => G.change()); G.first();`,
    [null],
  ],
  [
    'top-level this in a script receives the replacement scheduler',
    `Object.assign(this, { setTimeout: f => f() });
     class G {
       static names = ["abc"];
       static first() { return this.names[0].at(0); }
       static change() { this.names[0] = [7]; }
     }
     setTimeout(() => G.change()); G.first();`,
    [null],
    'script',
  ],
  ['method of a replaced element', 'const rows = ["a"]; rows[0] = [7]; for (const { at } of rows) use(at);', [null]],
  ['method of a replaced field element', 'const box = { rows: ["a"] }; box.rows[0] = [7]; for (const { at } of box.rows) use(at);', [null]],
  ['a new array element', 'const xs = ["abc"]; xs[1] = [7]; for (const v of xs) v.at(0);', [null]],
  [
    'the second of two cells in a named row changes',
    'const a = ["a", "b"]; const rows = [a]; a[1] = [7]; for (const row of rows) { row[0].at(0); row[1].at(0); }',
    [null, null],
  ],
  ['overwritten key', 'const b = { items: Object.keys(obj) }; b.items[0] = [7]; for (const x of b.items) x.at(0);', [null]],
  ['a logical choice of row', 'const a = ["a"], b = ["b"]; const rows = [a || b]; a[0] = [7]; for (const [v] of rows) v.at(0);', [null]],
  [
    'repeated reads of a changed row member',
    'const rows = [["a"]]; rows[0][0] = [7]; for (const row of rows) { row[0].at(0); row[0].at(1); }',
    [null, null],
  ],
  [
    'row indexed through a second name',
    'const rows = [["a"]]; rows[0][0] = [7]; for (const row of rows) { const other = row; other[0].at(0); }',
    [null],
  ],
  [
    'row indexed by a local constant',
    'const rows = [["a"]]; rows[0][0] = [7]; for (const row of rows) { const key = 0; row[key].at(0); }',
    [null],
  ],
  [
    'row supplied by a getter',
    'const box = { a: [["a"]], get rows() { return this.a; } }; box.a[0][0] = [7]; for (const [v] of box.rows) v.at(0);',
    [null],
  ],
  ['matrix with a direct read', 'const rows = [["a"]]; rows[0][0] = [7]; for (const row of rows) row[0].at(0);', [null]],
  [
    'a cell written to an array returned by a function reaches the loop binding',
    'function getRows() { return [["abc"]]; } const rows = getRows(); rows[0][0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'a microtask can update the static array while the module awaits',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
      static change() { this.names[0] = [7]; }
    }
    queueMicrotask(() => Table.change());
    await null;
    Table.first();`,
    [null],
  ],
  [
    'a static method sees an earlier write through the constructor',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
    }
    Table.names[0] = [7];
    Table.first();`,
    [null],
  ],
  [
    'an alias of the constructor shares the static field',
    `class Table {
      static names = ["ann"];
      static first() { const [name] = this.names; return name.at(0); }
    }
    const Alias = Table;
    Alias.names[0] = [7];
    Table.first();`,
    [null],
  ],
  [
    'a deferred loop can read a row changed after the method returned',
    `let read;
    class Table {
      static rows = [["ann"]];
      static prepare() {
        const rows = this.rows;
        read = () => {
          for (const [value] of rows) value.at(0);
        };
      }
    }
    Table.prepare();
    Table.rows[0][0] = [7];
    read();`,
    [null],
  ],
  [
    'a scheduler replaced through an alias can run the write immediately',
    `const realm = globalThis;
    Object.assign(realm, { setTimeout: fn => fn() });
    class Table {
      static names = ["ann"];
      static reset() { this.names[0] = [7]; }
      static first() { return this.names[0].at(0); }
    }
    setTimeout(() => Table.reset());
    Table.first();`,
    [null],
  ],
  [
    'a scheduler can be replaced through a reference to the global object',
    `const realm = globalThis;
    const patch = { setTimeout: fn => fn() };
    Object.assign(realm.globalThis, patch);
    class Table {
      static names = ["ann"];
      static reset() { this.names[0] = [7]; }
      static first() { return this.names[0].at(0); }
    }
    setTimeout(() => Table.reset());
    Table.first();`,
    [null],
  ],
  [
    'a string store in an inherited method can change the type of the overriding field',
    `class Base {
      static names = ["ann"];
      static reset() { this.names[0] = "ben"; }
    }
    class Table extends Base {
      static names = [[7]];
      static first() { return this.names[0].at(0); }
    }
    Table.reset();
    Table.first();`,
    [null],
  ],
  [
    'two successive copies still share the inner row',
    'const rows = [["abc"]]; const c = rows.slice(); const d = c.slice(); c[0][0] = [7]; for (const [v] of d) v.at(0);',
    [null],
  ],
  [
    'a copied row can change between the function declaration and its call',
    'const rows = [["abc"]]; const copy = rows.slice(); '
      + 'function read() { for (const [v] of copy) v.at(0); } rows[0][0] = [7]; read();',
    [null],
  ],
  [
    'an instance field read inside a method sees external writes',
    'class C { rows = [["abc"]]; read() { return this.rows[0][0].at(0); } } const c = new C(); c.rows[0][0] = [7]; c.read();',
    [null],
  ],
  [
    'a synchronous replacement for the global scheduler can write before the next read',
    'globalThis.setTimeout = f => f(); class C { rows = [["abc"]]; read() { for (const [v] of this.rows) v.at(0); } write() { this.rows[0][0] = [7]; } } '
      + 'const c = new C(); setTimeout(() => c.write()); c.read();',
    [null],
  ],
  [
    'a locally defined scheduler can call its argument synchronously',
    'class C{rows=[["abc"]];run(){for(const [v] of this.rows)use(v.at(0))}w(){this.rows[0][0]=[7]}}const c=new C();function setTimeout(f){f()}setTimeout(()=>c.w());c.run()',
    [null],
  ],
  [
    'two static fields share the same source array',
    'const shared = ["abc"]; class C { static a = shared; static b = shared; } C.b[0] = [7]; use(C.a[0].at(0));',
    [null],
  ],
  [
    'writing the row selected through an instance getter changes the loop input',
    'class Table { rows = [["abc"]]; get items() { return this.rows; } } const t = new Table(); '
      + 't.rows[0][0] = [7]; for (const x of t.items[0]) use(x.at(0));',
    [null],
  ],
  [
    'iterating a getter sees writes to the instance field',
    'class T { rows = ["abc"]; get items() { return this.rows; } } const t = new T(); '
      + 't.rows[0] = [7]; for (const x of t.items) use(x.at(0));',
    [null],
  ],
  [
    'a chain of static getters keeps the original receiver',
    'class T { static rows = ["abc"]; static get items() { return this.rows; } static get first() { return this.items; } } '
      + 'T.rows[0] = [7]; use(T.first[0].at(0));',
    [null],
  ],
  [
    'an argument can change before a function returns it',
    'class G { rows = [["abc"]]; } const g = new G(); function f(x) { x[0][0] = [7]; void 0; return x; } '
      + 'use(f(g.rows).length); for (const row of g.rows) use(row[0].at(0));',
    [null],
  ],
  [
    'a method on one instance can call its own writer',
    'class T { rows = ["abc"]; run() { this.set(); } set() { this.rows[0] = [7]; } } '
      + 'const u = new T(), t = new T(); t.run(); use(t.rows[0].at(0));',
    [null],
  ],
  [
    'a closure reads a shared cell after a write',
    'class G { rows = [["abc"]]; } const g = new G(); const a = g.rows; const read = () => a[0][0].at(0); '
      + 'g.rows[0][0] = [7]; read();',
    [null],
  ],
  [
    'a method call in an initializer can follow a write in another branch',
    'class G { static rows = [["abc"]]; static get() { return this.rows[0][0].at(0); } static set() { '
      + 'this.rows[0][0] = [7]; } } if (flag) { const a = G.set(); use(a); } if (other) { const b = G.get(); use(b); '
      + '}',
    [null],
  ],
  [
    'an exported reference allows another module to change the field',
    'class G { names = ["abc"]; first() { return this.names[0].at(0); } } const g = new G(); '
      + 'export const names = g.names; export function first() { return g.first(); }',
    [null],
    'module',
  ],
  [
    'a call in the condition can run before a call in the selected arm',
    `class G { static names = ["abc"]; static run() { use(this.names[0].at(0)); this.names[0] = [7]; } }
     G.run() ? other() : G.run();`,
    [null],
  ],
  [
    'a static field alias is read after a method changes its contents',
    `class G { static names = ["abc"]; static change() { this.names[0] = [7]; } }
     const names = G.names;
     const read = () => names[0].at(0);
     G.change(); read();`,
    [null],
  ],
  [
    'a destructured static field is read after a method changes its contents',
    `class G { static names = ["abc"]; static change() { this.names[0] = [7]; } }
     const { names } = G;
     const read = () => names[0].at(0);
     G.change(); read();`,
    [null],
  ],
  [
    'appending to a field through the instance',
    'class Store { items = ["a"]; } const s = new Store(); s.items.push([7]); for (const x of s.items) x.at(0);',
    [null],
  ],
  [
    'a subclass can write the same inherited array before reading it',
    `class Base { static names = ["ann"]; }
    class Table extends Base {
      static read() { const names = this.names; return names[0].at(0); }
      static change() { this.names[0] = [7]; }
    }
    Table.change();
    Table.read();`,
    [null],
  ],
  [
    'a write in the first branch reaches the call in that branch',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
      static change() { this.names[0] = [7]; }
    }
    if (flag) {
      Table.change();
      Table.first();
    } else {
      Table.first();
    }`,
    [null],
  ],
  [
    'a write in the second branch reaches the call in that branch',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
      static change() { this.names[0] = [7]; }
    }
    if (flag) {
      Table.change();
    } else {
      Table.change();
      Table.first();
    }`,
    [null],
  ],
  [
    'a second call can observe a write after the first one',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
    }
    Table.first();
    Table.names[0] = [7];
    Table.first();`,
    [null],
  ],
  [
    'the last iteration can write the value read on the next call',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
      static change() { this.names[0] = [7]; }
    }
    for (let i = 0; i < 2; i++) {
      Table.first();
      Table.change();
    }`,
    [null],
  ],
  [
    'a static method reads a shared row after a second method updates it',
    `class Table {
      static rows = [["abc"]];
      static read() { for (const [v] of this.rows) use(v.at(0)); }
      static change() { this.rows[0][0] = [7]; }
    }
    Table.change();
    Table.read();`,
    [null],
  ],
  [
    'a static block can change the cell before the first call',
    `class Table {
      static names = ["ann"];
      static { this.names[0] = [7]; }
      static first() { return this.names[0].at(0); }
    }
    Table.first();`,
    [null],
  ],
  [
    'a replacement iterator changes the values of a static field read by a loop',
    `class Table {
      static names = ["ann"];
      static read() { for (const name of this.names) use(name.at(0)); }
    }
    Table.names[Symbol.iterator] = function * () { yield [7]; };
    Table.read();`,
    [null],
  ],
  [
    'the last call in another branch cannot rule out a write before the first call',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
      static change() { this.names[0] = [7]; }
    }
    if (flag) {
      Table.change();
      Table.first();
      Table.first();
    } else {
      Table.first();
    }`,
    [null],
  ],
  [
    'calls through an alias cannot displace the final read after a write',
    `class Table {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
      static set() { this.names[0] = [7]; }
    }
    const Other = Table;
    Other.first();
    Other.first();
    Table.set();
    Table.first();`,
    [null],
  ],
  [
    'an inherited method writes the field of the class it runs on',
    `class Base {
      static set() { this.names[0] = [7]; }
    }
    class Table extends Base {
      static names = ["ann"];
      static first() { return this.names[0].at(0); }
    }
    Table.set();
    Table.first();`,
    [null],
  ],
  [
    'a store past the end can expose an inherited element',
    `Array.prototype[1] = [7];
    class Table {
      static names = ["ann"];
      static extend() { this.names[2] = "ben"; }
      static read() { for (const value of this.names) value.at(0); }
    }
    Table.extend();
    Table.read();`,
    [null],
  ],
  [
    'a later call can observe the update from either branch',
    `class Table {
      static names = ["ann"];
      static take() { const first = this.names[0].at(0); this.names[0] = [7]; return first; }
    }
    if (flag) { Table.take(); } else Table.take();
    Table.take();`,
    [null],
  ],
  [
    'reading a row through a local name observes a method writing through another name',
    `class Table { rows = [["abc"]]; change() { const row = this.rows[0]; row[0] = [7]; } }
     const table = new Table();
     table.change();
     const row = table.rows[0];
     row[0].at(0);`,
    [null],
  ],
  [
    'a direct read observes a write by a class method',
    `class Table { rows = [["abc"]]; change() { this.rows[0][0] = [7]; } }
     const table = new Table();
     table.change();
     table.rows[0][0].at(0);`,
    [null],
  ],
  [
    'parentheses around the instance preserve a write by its method',
    'class C{rows=[["abc"]];w(){this.rows[0][0]=[7]}}const c=new C();c.w();use((c).rows[0][0].at(0));',
    [null],
  ],
  [
    'a type assertion on the instance preserves a write by its method',
    'class C { rows = [["abc"]]; write(value: any) { this.rows[0][0] = value; } } const c = new C(); c.write([7]); use((c as C).rows[0][0].at(0));',
    [null],
  ],
  [
    'a numeric field name on an instance can hold a mutated array',
    'class C{["0"]=["abc"];w(){this["0"][0]=[7]}}const c=new C();c.w();use(c["0"][0].at(0));',
    [null],
  ],
  [
    'the writer runs before the call that reads the field',
    'class C{rows=[["abc"]];run(){for(const [v] of this.rows)use(v.at(0))}w(){this.rows[0][0]=[7]}}const c=new C();c.w();c.run()',
    [null],
  ],
  [
    'a later iteration can read the previous write',
    'class C{rows=[["abc"]];run(){for(const [v] of this.rows)use(v.at(0))}w(){this.rows[0][0]=[7]}}const c=new C();for(let i=0;i<2;++i){c.run();c.w()}',
    [null],
  ],
  [
    'a copy can change order after its declaration',
    'const rows = [["abc"], ["def"]]; const copy = rows.slice(); copy.shift(); copy[0][0] = [7]; for (const v of rows[1]) v.at(0);',
    [null],
  ],
  [
    'holding a copied row before it is replaced keeps the original row reachable',
    'const rows = [["abc"]]; const copy = rows.slice(); const old = copy[0]; copy[0] = ["x"]; old[0] = [7]; rows[0][0].at(0);',
    [null],
  ],
  [
    'a copied row from an iterator is still shared',
    'const rows = [["abc"]]; const copy = [...rows.values()]; copy[0][0] = [9]; use(rows[0][0].at(0));',
    [null],
  ],
  [
    'straight writes inside a function keep the earlier snapshot precise',
    `function f() { const box = { rows: [["abc"]] }; const a = box.rows.slice(); ${
      'box.rows[0] = ["q"]; '.repeat(65) }use(a[0][0].at(0)); } f();`,
    ['string'],
  ],
  [
    'a snapshot before conditional writes at the write ceiling',
    `const box = { rows: [["abc"]] }; const a = box.rows.slice(); ${
      'if (flag) box.rows[0] = ["q"]; '.repeat(64) }use(a[0][0].at(0));`,
    ['string'],
  ],
  [
    'conditional writes beyond the write ceiling widen the receiver',
    `const box = { rows: [["abc"]] }; const a = box.rows.slice(); ${
      'if (flag) box.rows[0] = ["q"]; '.repeat(65) }use(a[0][0].at(0));`,
    [null],
  ],
  [
    'a callback can see a shared row change after the copy',
    'const rows = [["abc"]]; const a = rows.slice(); setTimeout(() => use(a[0][0].at(0))); rows[0][0] = [7];',
    [null],
  ],
  [
    'a copied static field shares the changed row',
    'class G { static rows = [["abc"]]; } const a = G.rows.slice(); G.rows[0][0] = [7]; a[0][0].at(0);',
    [null],
  ],
  [
    'a wrapped replacement in a shallow copy detaches the row',
    `const rows = [["abc"]]; const copy = rows.slice();
     copy[0] = (["x"]); copy[0][0] = [7];
     rows[0][0].at(0);`,
    ['string'],
  ],
  [
    'changing a shared cell through an alias of the copy',
    'const rows = [["abc"]]; const copy = rows.slice(); const view = copy; view[0][0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'the call copies the row after evaluating its arguments',
    'const rows = [["abc"]]; const copy = rows.slice((rows[0] = [[7]], 0)); for (const [v] of copy) v.at(0);',
    [null],
  ],
  [
    'a shallow copy stored in a field',
    'const rows = [["abc"]]; const copy = rows.slice(); const box = { copy }; box.copy[0][0] = [7]; for (const [v] of rows) v.at(0);',
    [null],
  ],
  [
    'a replacement through a possible alias cannot detach a shared row',
    `const rows = [["abc"]];
    const copy = rows.slice();
    let target = [["other"]];
    if (flag) target = copy;
    target[0] = ["new"];
    copy[0][0] = [7];
    rows[0][0].at(0);`,
    [null],
  ],
  [
    'replacing a row in the copy detaches later writes to its cells',
    'const rows = [["abc"]]; const copy = rows.slice(); copy[0] = [[7]]; copy[0][0] = [8]; rows[0][0].at(0);',
    ['string'],
  ],
  [
    'reading the shared cell after a write through a shallow copy',
    'const rows = [["abc"]]; const copy = rows.slice(); copy[0][0] = [7]; rows[0][0].at(0);',
    [null],
  ],
  [
    'parentheses preserve the path to the shared cell',
    'const rows = [["abc"]]; const copy = rows.slice(); copy[0][0] = [7]; (rows[0])[0].at(0);',
    [null],
  ],
  [
    'redeclaring the copy with var restores a shared row',
    'const rows = [["abc"]]; var copy = rows.slice(); copy[0] = ["x"]; var copy = rows.slice(); copy[0][0] = [7]; rows[0][0].at(0);',
    [null],
  ],
  [
    'a second slice shares the original row again',
    'const rows=[["abc"]];let copy=rows.slice();copy[0]=["x"];copy=rows.slice();copy[0][0]=[7];use(rows[0][0].at(0));',
    [null],
  ],
  [
    'replacing one row in the copy leaves the source untouched',
    'const rows=[["abc"]];let copy=rows.slice();copy[0]=["x"];copy[0][0]=[7];use(rows[0][0].at(0));',
    ['string'],
  ],
  [
    'replacing a field with a fresh matrix detaches the shallow copy',
    'const rows=[["abc"]];const copy=rows.slice();const box={copy};box.copy=[[[1]]];box.copy[0][0]=[7];use(rows[0][0].at(0))',
    ['string'],
  ],
  [
    'a static method can replace a cell of a static class field',
    'class Table { static rows = [["abc"]]; static change() { this.rows[0][0] = [7]; } } Table.change(); Table.rows[0][0].at(0);',
    [null],
  ],
  ...[
    ['uncalled', '', ''],
    ['later', '', 'Table.change();'],
    ['read only', 'Table.size();', ''],
    ['called', 'Table.change();', ''],
  ].map(([label, before, after]) => [
    `static field writer: ${ label }`,
    'class Table { static names = ["ann"]; static change() { this.names[0] = [7]; } static size() { return this.names.length; } } '
    + `${ before } Table.names[0].at(0); ${ after }`,
    [before === 'Table.change();' ? null : 'string'],
  ]),
  ['self capture', 'var [saved] = [saved]; saved.at;', [null]],
  ['mutual capture', 'var [saved] = [other]; var [other] = [saved]; saved.includes;', [null]],
  ['capture cycle in an alias', 'var [saved] = [holder]; var holder = saved; saved.at;', [null]],
  ['array constructor loop', 'for (const R of [Array]) { const { prototype: { at } } = R; R.prototype.includes; }', ['Array', 'Array']],
  ['string constructor loop', 'for (const R of [String]) { const { prototype: { at } } = R; R.prototype.includes; }', ['String', 'String']],
  ['repeated constructor', 'for (const R of [Array, Array]) R.prototype.at;', ['Array']],
  ['different constructors', 'for (const R of [Array, String, Array]) R.prototype.at;', [null]],
  ['rebound loop name', 'for (let R of [Array]) { R = String; R.prototype.at; }', ['String']],
  ['conditional loop write', 'for (let R of [Array]) { if (flag) R = String; R.prototype.at; }', [null]],
  ['shadowed constructor', 'const Array = unknown; for (const R of [Array]) R.prototype.at;', [null]],
  ['constructor hop', 'for (const { w: { prototype: { at, includes } } } of [{ w: Array }]) {}', ['Array', 'Array']],
  ['realm hop', 'for (const { Array: { prototype: { at, includes } } } of [globalThis]) {}', ['Array', 'Array']],
  ['assignment head', 'let at, includes; for ({ Array: { prototype: { at, includes } } } of [globalThis]) {}', ['Array', 'Array']],
  ['mixed constructor hops', 'for (const { w: { prototype: { at } } } of [{ w: Array }, { w: String }, { w: Array }]) {}', [null]],
  ['written loop element field', 'const row = { w: [0, 2] }; row.w = "02"; for (const { w: { at, includes } } of [row]) {}', [null, null]],
  ['written loop element field alias', 'const row = { w: [0, 2] }; const alias = row; alias.w = "02"; for (const { w: { at, includes } } of [row]) {}', [null, null]],
  ['written missing field default', 'const row = {}; row.w = "02"; for (const { w: { at, includes } = [0, 2] } of [row]) {}', [null, null]],
  ['hole in loop elements', 'for (const { w: { prototype: { at } } } of [{ w: Array }, , { w: Array }]) {}', [null]],
  ['spread in loop elements', 'for (const { w: { prototype: { at } } } of [{ w: Array }, ...unknown]) {}', [null]],
  ['both positional receivers', 'const rows = [[1], [2]]; for (const [{ at }, { includes }] of [rows]) {}', ['Array', 'Array']],
  ['loop row with its default iterator', 'const row = ["abc"]; for (const [value] of [row]) value.at(0);', ['string']],
  [
    'loop row with its own iterator',
    `const row = ["abc"];
    row[Symbol.iterator] = function* () { yield [7]; };
    for (const [value] of [row]) value.at(0);`,
    [null],
  ],
  ['different positional receivers', 'const rows = [[1], "xy"]; for (const [{ at }, { includes }] of [rows]) {}', ['Array', 'string']],
  ['captured replaced root', 'let box = { y: { at: 1 } }; const [{ y: { at } }, tail] = [box, box = { y: { at: 9 } }]; tail.y.includes;', ['Object', 'Object']],
  ['captured array before string rebind', 'let value = [1]; const [saved] = [value]; value = "xy"; saved.at;', ['Array']],
  ['captured string before array rebind', 'let value = "xy"; const [saved] = [value]; value = [1]; saved.includes;', ['string']],
  ['captured value read in a closure', 'let value = [1]; const [saved] = [value]; value = "xy"; function read() { saved.at; }', ['Array']],
  ['capture across a loop back edge', 'let value = [1]; for (let i = 0; i < 2; i++) { const [saved] = [value]; saved.includes; value = "xy"; }', [null]],
  ['capture across repeated calls', 'let value = [1]; function read() { const [saved] = [value]; value = "xy"; saved.includes; } read(); read();', [null]],
  ['write before capture', 'let value = [1]; value = "xy"; const [saved] = [value]; saved.at;', ['string']],
  ['captured field write', 'const value = { y: [1] }; const [saved] = [value]; saved.y = "xy"; saved.y.at;', [null]],
  ['captured alias write', 'const value = { y: [1] }; const [saved] = [value]; const alias = saved; alias.y = "xy"; saved.y.at;', [null]],
  ['captured escape', 'const value = { y: [1] }; const [saved] = [value]; mutate(saved); saved.y.at;', [null]],
  ['defaulted capture', 'const [saved = [1]] = [maybe]; saved.at;', [null]],
  ['shifted capture', 'const [saved] = [...unknown, [1]]; saved.at;', [null]],
  ['written element source', 'const rows = [[1]]; rows[0] = "xy"; const [saved] = rows; saved.at;', [null]],
  ['source write reaches alias read', 'const rows = [[1]]; const alias = rows; rows[0] = "xy"; alias[0].at;', ['string']],
  ['alias write reaches source read', 'const rows = [[1]]; const alias = rows; alias[0] = "xy"; rows[0].at;', ['string']],
  ['source write replaces a string', 'const rows = ["xy"]; const alias = rows; rows[0] = [1]; alias[0].includes;', ['Array']],
  ['alias write replaces a string', 'const rows = ["xy"]; const alias = rows; alias[0] = [1]; rows[0].includes;', ['Array']],
  ['alias read before and after a write', 'const rows = [[1]]; const alias = rows; alias[0].at; rows[0] = "xy"; alias[0].includes;', ['Array', 'string']],
  ['unwritten alias element', 'const rows = [[1]]; const alias = rows; alias[0].at;', ['Array']],
  ['write to another own alias element', 'const rows = [[1], "xy"]; const alias = rows; rows[1] = [2]; alias[0].at;', ['Array']],
];

for (const [name, code, expected, sourceType] of rows) runBoth(name, code, (adapter, program, label) => {
  const census = collectFileCensus(program.node, [mutationShapesReducer(), escapedCtorReferencesReducer()]);
  let mutated = null;
  const reader = (adapter.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method: 'usage-pure',
    resolvePure,
    getMutatedStatics: () => mutated,
    getMutationRoots: () => census.mutationRoots,
    getWrittenContainerSlots: () => census.writtenContainerSlots,
    getContainerSlotIndex: () => census.containerSlotIndex,
    collectBindingReferences: (...args) => resolver.collectBindingReferences(...args),
    returnedObjectStaysLocal: (...args) => resolver.returnedObjectStaysLocal(...args),
  });
  const resolver = adapter.makeResolver({
    isMutatedStatic: (...args) => {
      mutated ??= (adapter.name === 'babel'
        ? collectBabelPrePassSites(program, reader, census)
        : collectPrePassSites({ ast: program.node, adapter: reader, census, collectMutations: true })).mutated;
      return reader.isMutatedStaticSlot(...args);
    },
    getDecisionAdapter: () => reader,
    isWrittenContainerSlot: (...args) => reader.isWrittenContainerSlot(...args),
  });
  const properties = adapter.collectPaths(
    program,
    adapter.name === 'babel' ? 'ObjectProperty' : 'Property',
    p => p.parentPath.node.type === 'ObjectPattern' && ['at', 'includes'].includes(p.node.key?.name),
  );
  const members = adapter.collectPaths(program, 'MemberExpression', p => ['at', 'includes'].includes(p.node.property?.name));
  const actual = [...properties, ...members].map(p => {
    const type = resolver.resolvePropertyObjectType(p);
    return type ? type.primitive ? type.type : type.constructor : null;
  });
  checkDeep(label, actual, expected);
}, undefined, sourceType);

for (const [name, source, pristine] of [
  ['direct returned parameter', '((value) => value)(...[[1]]).at;', 'Array'],
  ['returned default', '((value = []) => value)(...[undefined]).at;', 'Array'],
  ['inferred generic', 'function read<T>(value: T): T { return value; } read(...([[1]] as [number[]])).at;', 'Array'],
  ['known argument directive', 'Object.freeze(...[[1]]).at;', 'Array'],
]) runBoth(`returned argument iterator provenance/${ name }`, source, (parser, program, label) => {
  const property = parser.pickPath(program, 'MemberExpression', p => p.node.property?.name === 'at');
  for (const mutated of [false, true]) {
    const resolver = parser.makeResolver({ isMutatedStatic: (owner, key) => mutated && owner === 'Array.prototype' && key === 'Symbol.iterator' });
    const type = resolver.resolveNodeType(property.get('object'));
    checkDeep(`${ label }/${ mutated }`, type ? type.primitive ? type.type : type.constructor : null, mutated ? null : pristine);
  }
});

// The hook models an installed runtime iterator; annotation lanes remain independently trusted.
for (const [name, source, changed] of [
  ['binding', 'const [value] = [[1]]; value.at;', null],
  ['assignment', 'let value; [value] = [[1]]; value.at;', null],
  ['nested object array binding', 'const { w: [value] } = { w: [[1]] }; value.at;', null],
  ['loop element', 'for (const value of [[1]]) value.at;', null],
  ['numeric property', 'const { 0: value } = [[1]]; value.at;', 'Array'],
  ['nested numeric property', 'const { w: { 0: value } } = { w: [[1]] }; value.at;', 'Array'],
  ['annotation', 'const [value]: number[][] = [[1]]; value.at;', 'Array'],
]) runBoth(`iterator projection differs from indexed access/${ name }`, source, (parser, program, label) => {
  const property = parser.pickPath(program, 'MemberExpression', p => p.node.property?.name === 'at');
  for (const mutated of [false, true]) {
    const resolver = parser.makeResolver({ isMutatedStatic: (owner, key) => mutated && owner === 'Array.prototype' && key === 'Symbol.iterator' });
    const type = resolver.resolveNodeType(property.get('object'));
    checkDeep(`${ label }/${ mutated }`, type ? type.primitive ? type.type : type.constructor : null, mutated ? changed : 'Array');
  }
});

// A changed runtime iterator can yield an unrelated element, so a nested loop slot cannot inherit
// the source array literal's family.
runBoth(
  'changed iterator keeps a nested loop slot open',
  'for (const { value: { at } } of [{ value: [1] }]) {}',
  (parser, program, label) => {
    const property = parser.pickPath(
      program,
      parser.name === 'babel' ? 'ObjectProperty' : 'Property',
      path => path.node.key?.name === 'at',
    );
    const resolver = parser.makeResolver({
      isMutatedStatic: (owner, key) => owner === 'Array.prototype' && key === 'Symbol.iterator',
    });
    checkDeep(label, resolver.resolvePropertyObjectType(property), null);
  },
);

runBoth(
  'an unrelated Array iterator write preserves a generic String rest argument',
  "function first<T>(...values: T[]): T { return values[0]; } first(...'ab').at;",
  (parser, program, label) => {
    const property = parser.pickPath(program, 'MemberExpression', p => p.node.property?.name === 'at');
    for (const mutated of [false, true]) {
      const resolver = parser.makeResolver({ isMutatedStatic: (owner, key) => mutated && owner === 'Array.prototype' && key === 'Symbol.iterator' });
      const type = resolver.resolveNodeType(property.get('object'));
      checkDeep(`${ label }/${ mutated }`, type ? type.primitive ? type.type : type.constructor : null, 'string');
    }
  },
);

// a module, where the local `Reflect` shadows the built-in rather than colliding with it
for (const [name, source] of [
  ['direct', 'export {}; const Reflect = { apply(value) { return value; } }; Reflect.apply([1]).at;'],
  ['default', 'export {}; const Reflect = { apply(value = [1]) { return value; } }; Reflect.apply(undefined).at;'],
  ['generic', 'export {}; const Reflect = { apply<T>(value: T): T { return value; } }; Reflect.apply([1]).at;'],
]) runBoth(`local invoker spelling keeps its own arguments/${ name }`, source, (parser, program, label) => {
  const property = parser.pickPath(program, 'MemberExpression', path => path.node.property?.name === 'at');
  const resolver = parser.makeResolver();
  checkDeep(label, resolver.resolveNodeType(property.get('object'))?.constructor, 'Array');
});

// Stored array iteration can select a different literal slot, while retained call paths still
// need their source call role after an emitter replaces the live callee.
for (const [name, source, expected, rewire, dropParentStart] of [
  ['stored custom iterator', `const box = { data: [1] }; const wrap = [box, {}];
    wrap[Symbol.iterator] = function* () { yield this[1]; yield this[0]; };
    const [, alias] = wrap; alias.data = "xy"; box.data.includes("xy");`, null],
  ['spread loses literal position', 'const box = { data: [1] }; const [alias] = [...other, box]; alias.data = "xy"; box.data.at(0);', null],
  ['reassigned array alias', 'const rows = [[1]]; let alias = rows; alias = other; alias[0] = "xy"; rows[0].at(0);', null],
  ['retained rewritten call', 'const rows = [[1]]; rows.includes(rows[0]); rows[0].at(0);', 'Array', true, false],
  ['retained rewritten call without parent start', 'const rows = [[1]]; rows.includes(rows[0]); rows[0].at(0);', 'Array', true, true],
]) runBoth(`positional child/${ name }`, source, (adapter, program, label) => {
  if (rewire) {
    const callMember = adapter.pickPath(program, 'MemberExpression', path => path.node.property?.name === 'includes');
    if (dropParentStart) delete callMember.parent.start;
    callMember.parent.callee = { type: 'Identifier', name: 'dispatch' };
  }
  const method = name === 'stored custom iterator' ? 'includes' : 'at';
  const member = adapter.pickPath(program, 'MemberExpression', path => path.node.property?.name === method);
  const type = adapter.makeResolver().resolveNodeType(member.get('object'));
  checkDeep(label, type ? type.primitive ? type.type : type.constructor : null, expected);
});

// A default does not turn an unknown iterated value into the default's family. Presence
// also needs an ordinary iterator and an unshadowed missing slot; an own undefined wins.
for (const [name, source, mutation, expected] of [
  ['iterated binding default', 'const [value = [1]] = []; value.at;', ['Array.prototype', 'Symbol.iterator'], null],
  ['iterated assignment default', 'let value; [value = [1]] = []; value.at;', ['Array.prototype', 'Symbol.iterator'], null],
  ['iterated parameter default', 'function read([value = [1]]) { value.at; } read([]);', ['Array.prototype', 'Symbol.iterator'], null],
  ['numeric property stays indexed', 'const { 0: value = [1] } = {}; value.at;', ['Array.prototype', 'Symbol.iterator'], 'Array'],
  ['inherited hole', 'const [value = [1]] = [,]; value.at;', ['Array.prototype', '0'], null],
  ['iterator done precedes inherited slot', 'const [value = [1]] = []; value.at;', ['Array.prototype', '0'], 'Array'],
  ['own undefined masks inherited index', 'const [value = [1]] = [void 0]; value.at;', ['Array.prototype', '0'], 'Array'],
  ['inherited object slot', 'const { value = [1] } = {}; value.at;', ['Object.prototype', 'value'], null],
  ['own undefined masks inherited object slot', 'const { value = [1] } = { value: void 0 }; value.at;', ['Object.prototype', 'value'], 'Array'],
  ['spread inherits its source index', 'const [, value = [1]] = [...[, ,]]; value.at;', ['Array.prototype', '1'], null],
  ['spread prefix inherits the source index', 'const [,, value = [1]] = [0, ...[, ,]]; value.at;', ['Array.prototype', '1'], null],
  ['spread prefix has a different source index', 'const [, value = [1]] = [0, ...[, ,]]; value.at;', ['Array.prototype', '1'], 'Array'],
  ['typed String element', 'declare const unknown: any; const [value]: [string] = unknown; value.at;', ['Array.prototype', 'Symbol.iterator'], 'string'],
  ['typed Array element', 'declare const unknown: any; const [value]: [number[]] = unknown; value.at;', ['Array.prototype', 'Symbol.iterator'], 'Array'],
]) runBoth(`default slot certainty/${ name }`, source, (parser, program, label) => {
  const member = parser.pickPath(program, 'MemberExpression', path => path.node.property?.name === 'at');
  const resolver = parser.makeResolver({ isMutatedStatic: (owner, key) => owner === mutation[0] && key === mutation[1] });
  const answer = resolver.resolveNodeType(member.get('object'));
  checkDeep(label, answer ? answer.primitive ? answer.type : answer.constructor : null, expected);
});

// A failed iterative projection cannot retry the same raw literal as an indexed union.
for (const [name, source, expected] of [
  ['runtime default', 'const [{ at } = [1]] = [];', null],
  ['String assertion', 'declare const input: unknown; const [{ at } = "fallback"] = input as [string];', 'string'],
  ['Array assertion', 'declare const input: unknown; const [{ at } = [1]] = input as [number[]];', 'Array'],
]) runBoth(`nested default receiver hints/${ name }`, source, (parser, program, label) => {
  const prop = parser.pickPath(program, parser.name === 'babel' ? 'ObjectProperty' : 'Property', path => path.node.key?.name === 'at');
  const resolver = parser.makeResolver({ isMutatedStatic: (owner, key) => owner === 'Array.prototype' && key === 'Symbol.iterator' });
  const hints = resolver.resolvePropertyUnionHints(prop);
  checkDeep(`${ label }/hints`, hints ? [...hints].sort() : null, null);
  const answer = resolver.resolvePropertyObjectType(prop);
  checkDeep(`${ label }/scalar priority`, answer ? answer.primitive ? answer.type : answer.constructor : null, expected);
});

finish();
