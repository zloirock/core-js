// A write through a chain of wrappers re-homes onto the container the chain ends at one wrapper level per round,
// and a chain longer than the rounds the census takes names nothing past them: the containers its records would
// still reach are left unnamed instead of serving their literal's stale slot. The chains below run through both
// emitters in both usage methods - within the ceiling, just past it and far past it - and the read off the chain's
// end owes the written constructor whichever way: usage-global loads its static, usage-pure leaves the read
// unserved and the constructor on the entry that carries its statics. A chain no record moves along stays named
import assert from 'node:assert/strict';
import { transformAsync, transformSync } from '@babel/core';
import plugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';
import { createChecker, scenarioSource } from './harness.mjs';

const { check, finish } = createChecker('wrapper-chain-depth');

// `c<n>` wraps `c<n - 1>` down to `c0`, which holds `Object`; the write either goes down the whole chain or lands
// on a container no chain holds
function chain(levels, writeThrough) {
  const lines = ['const c0 = { C: Object };', 'const spare = { C: Object };'];
  for (let level = 1; level <= levels; level++) lines.push(`const c${ level } = { next: c${ level - 1 } };`);
  lines.push(
    writeThrough ? `c${ levels }${ '.next'.repeat(levels) }.C = Map;` : 'spare.C = Map;',
    'export const grouped = c0.C.groupBy(list, pick);',
    'export const kept = spare.C;',
  );
  return lines.join('\n');
}

async function transformBoth(source, method) {
  const options = { method, version: '4.0', targets: { ie: 11 } };
  const babel = (await transformAsync(source, {
    filename: 'chain.mjs',
    configFile: false,
    babelrc: false,
    plugins: [[plugin, options]],
  })).code;
  const unplugin = createUnplugin(options).transform(source, 'chain.mjs')?.code ?? source;
  return { babel, unplugin };
}

for (const levels of [16, 65, 130]) {
  const global = await transformBoth(chain(levels, true), 'usage-global');
  const pure = await transformBoth(chain(levels, true), 'usage-pure');
  for (const [emitter, code] of Object.entries(global)) {
    check(
      `usage-global/${ emitter }: a write down ${ levels } wrappers loads the written static`,
      code.includes('import "core-js/modules/es.map.group-by";'),
      true,
    );
  }
  for (const [emitter, code] of Object.entries(pure)) {
    check(
      `usage-pure/${ emitter }: a read off the end of ${ levels } written wrappers is not served by name`,
      code.includes('_Object$groupBy'),
      false,
    );
    check(
      `usage-pure/${ emitter }: the constructor written down ${ levels } wrappers keeps its statics`,
      /import _Map from "@core-js\/pure\/actual\/map";/.test(code),
      true,
    );
  }
}

// ... and a chain past the ceiling that carries no write keeps its literal's slot named
const unwritten = await transformBoth(chain(130, false), 'usage-pure');
for (const [emitter, code] of Object.entries(unwritten)) {
  check(
    `usage-pure/${ emitter }: a read off the end of 130 unwritten wrappers is served by name`,
    code.includes('export const grouped = _Object$groupBy(list, pick);'),
    true,
  );
}

// Repeated unknown-slot writes contribute each possible constructor, up to the same walk limit as named slots.
for (const depth of [64, 65]) {
  const path = `box${ '.child'.repeat(depth) }`;
  const source = `const box = {}; box[first] = Map; box[second] = Object; export const result = ${ path }.groupBy(list, pick);`;
  const outputs = await transformBoth(source, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(
      `usage-global/${ emitter }: map groupBy after ${ depth } unknown-slot hops`,
      code.includes('import "core-js/modules/es.map.group-by";'),
      depth === 64,
    );
  }
}

// Count lookups of qualified container slots in the synchronous transform. The
// propagation limit keeps long chains from multiplying work at every reader.
function slotLookups(source, filename = 'chain.mjs', emitter = 'unplugin') {
  if (filename.endsWith('.ts')) scenarioSource(source);
  const { get } = Map.prototype;
  let lookups = 0;
  /* eslint-disable no-extend-native -- observe only this synchronous transform's qualified slot reads */
  try {
    Map.prototype.get = function (key) {
      // Abort a runaway transform before it exhausts the heap.
      if (typeof key === 'string' && /^c\d+#\d+\./.test(key)) assert.ok(++lookups <= 250_000, 'Unbounded wrapper propagation');
      return get.call(this, key);
    };
    const options = { method: 'usage-global', version: '4.0', targets: { ie: 11 } };
    if (emitter === 'babel') {
      // eslint-disable-next-line node/no-sync -- restore Map.prototype.get before any other task can run
      transformSync(source, {
        filename,
        configFile: false,
        babelrc: false,
        parserOpts: { createParenthesizedExpressions: true, plugins: filename.endsWith('.ts') ? ['typescript'] : [] },
        plugins: [[plugin, options]],
      });
    } else createUnplugin(options).transform(source, filename);
  } finally {
    Map.prototype.get = get;
  }
  /* eslint-enable no-extend-native -- the original lookup is restored */
  return lookups;
}

for (const depth of [65, 130, 260]) {
  const lookups = slotLookups(chain(depth, true));
  check(`qualified slot reads at ${ depth } wrappers (${ lookups })`, lookups > 0 && lookups <= 850 * depth, true);
}

for (const depth of [16, 32, 64]) {
  const read = `c0${ '.child'.repeat(depth) }.groupBy(list, pick)`;
  for (const [label, writes, filename] of [
    ['plain', 'c0[k1] = Map; c0[k2] = Object;'],
    ['parentheses', '(c0[k1] = (Map)); c0[k2] = (Object);'],
    ['cast', 'c0[k1] = Map as any; c0[k2] = Object as any;', 'chain.ts'],
  ]) {
    const type = label === 'cast' ? ': Record<string, any>' : '';
    const source = `export function f() { const c0${ type } = {}; ${ writes } return ${ read }; }`;
    for (const emitter of ['babel', 'unplugin']) {
      const lookups = slotLookups(source, filename, emitter);
      check(`${ emitter }: function-local wildcard reads, ${ label } at ${ depth } hops (${ lookups })`, lookups > 0 && lookups <= 16 * depth, true);
    }
  }
}

// A mutator records the argument as written, including its parser wrappers.
for (const [label, read, filename] of [
  ['optional', 'c0?.[i]'],
  ['parentheses', '(c0[i])'],
  ['cast', 'c0[i] as any', 'chain.ts'],
  ['sequence', '(side(), c0[i])'],
]) {
  const writes = Array.from({ length: 5 }, (_, i) => `if (flags[${ i }]) c0.push(${ read.replace('[i]', `[${ i }]`) });`);
  const type = filename ? ': any[]' : '';
  const source = `export function f(rows${ type }, flags${ type }, items${ type }) {
    const c0 = [...rows];
    ${ writes.join('\n') }
    return c0[0].fromEntries(items);
  }`;
  for (const emitter of ['babel', 'unplugin']) {
    const lookups = slotLookups(source, filename, emitter);
    check(`${ emitter }: repeated push with ${ label } (${ lookups })`, lookups > 0 && lookups < 500, true);
  }
}

// Adjacent rows can refer to each other through assignments at computed indices.
const adjacent = `
  export function layout(rows) {
    const c0 = [...rows];
    for (let i = 0; i + 1 < c0.length; i++) {
      const item = c0[i], next = c0[i + 1];
      if (item.type === 0 && next.type === 1) {
        item.document = item.text;
        item.type = next.type;
      }
    }
    for (let i = 1; i + 1 < c0.length; i++) {
      const item = c0[i], next = c0[i + 1], before = c0[i - 1];
      if (next.type === 2) before.document = [before.document, item.document, next.document];
      else {
        item.document = [item.document, next.document];
        item.type = -1;
      }
    }
    return c0;
  }
`;
for (const optional of [false, true]) {
  const source = optional ? adjacent.replaceAll('next.', 'next?.') : adjacent;
  for (const emitter of ['babel', 'unplugin']) {
    const lookups = slotLookups(source, 'chain.mjs', emitter);
    check(`${ emitter }: updates to adjacent rows, optional=${ optional } (${ lookups })`, lookups > 0 && lookups < 20_000, true);
  }
}

// A named write and a write on another array can each supply the only constructor.
for (const [label, source] of [
  [
    'exact index',
    `
      const rows = [...input];
      if (flag) rows[0] = { d: Object };
      rows[one] = rows[0];
      use(rows[1].d.fromEntries(items));
    `,
  ],
  [
    'two arrays',
    `
      const rows = [...input], bag = [{}, {}];
      for (let i = 0; i + 1 < rows.length; i++) {
        const cur = rows[i];
        if (flag) bag[i + 1].e = Object;
        if (flag) bag[i].e = bag[i + 1].e;
        if (flag) cur.d = bag[i].e;
      }
      use(rows[0].d.fromEntries(items));
    `,
  ],
]) {
  const outputs = await transformBoth(source, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: computed writes with ${ label }`, code.includes('es.object.from-entries'), true);
  }
}

// The same unknown-key writes can reach both rows. Only the second row has a named write to Type.
const rows = await transformBoth(`
  const rows = [];
  rows.push({}, {});
  rows[k] = rows[1];
  if (flag) rows[1].Type = Map;
  use(rows[0].Type.groupBy(items, fn));
`, 'usage-global');
for (const [emitter, code] of Object.entries(rows)) {
  check(`${ emitter }: named field of a row copied to an unknown index`, code.includes('es.map.group-by'), true);
}

// A later overwrite of the source cannot change the value copied to the previous row.
const capturedRows = await transformBoth(`
  const source = { G: Math };
  const { G: owner } = source;
  const rows = [...input];
  for (let i = 1; i < rows.length - 1; i++) {
    const row = rows[i], next = rows[i + 1], previous = rows[i - 1];
    if (first) previous.G = owner;
    if (second) row.G = next.G;
    if (third) row.G = {};
  }
  source.G = Object;
  rows[0].G.f16round(1);
`, 'usage-global');
for (const [emitter, code] of Object.entries(capturedRows)) {
  check(`${ emitter }: the previous row keeps the captured Math`, code.includes('es.math.f16round'), true);
}

// A conditional write of a primitive can coexist with a deeper write on another path.
for (const value of ['null', '`v`']) {
  const outputs = await transformBoth(`
    const box = {};
    Object.assign(box, init);
    if (flag) box.a = ${ value };
    box.a.b = Object;
    use(box.a.b.fromEntries(items));
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: nested write beside ${ value }`, code.includes('es.object.from-entries'), true);
  }
}

// A copied value can have a written field even when the initializer has no fields.
const copied = await transformBoth(`
  const state = { node: null };
  state.node = createNode();
  state.node.Type = Map;
  const stack = [];
  stack[0] = state.node;
  use(stack[0].Type.groupBy(items, fn));
`, 'usage-global');
for (const [emitter, code] of Object.entries(copied)) {
  check(`${ emitter }: written field of a copied value`, code.includes('es.map.group-by'), true);
}

// The first and last choices can reach the same object. Only the path through b leaves the
// assignment through a available for the final step. A single assignment cannot do both.
for (const [label, root, expected] of [
  ['shared', '{ a: row, b: row }', true],
  ['single', '{ a: row }', false],
]) {
  const outputs = await transformBoth(`
    const row = { c: { a: { v: Object } } };
    const cells = [${ root }];
    if (path[0]) cells[0] = cells[0].b;
    if (path[1]) cells[0] = cells[0].c;
    if (path[2]) cells[0] = cells[0].a;
    use(cells[0].v.fromEntries(items));
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: ${ label } slot path`, code.includes('es.object.from-entries'), expected);
  }
}

// A locally bound name can itself have slots; it cannot skip the rest of the path.
const bound = await transformBoth('const local = Map; const box = { a: {} }; box[k] = local;'
  + ' export const result = box.a.x.x.Map.groupBy(list, pick);', 'usage-global');
for (const [emitter, code] of Object.entries(bound)) {
  check(`${ emitter }: written binding keeps its own slot path`, code.includes('es.map.group-by'), false);
}

// A repeated binding at a different slot path can still reach a new owner.
// In particular, steps [1, 4, 3] take Map through b.G, a.G.G and c.G.
// Two names sharing a declarator can also read the same slot without a cycle.
for (const [entry, source] of [
  [
    'es.map.group-by',
    `
      const { a, b } = { a: { get G() { return b.G; } }, b: { G: Map } };
      a.G.groupBy(list, fn);
    `,
  ],
  [
    'es.map.group-by',
    `
      let a = { G: Array }, b = { G: { G: Map } }, c = { G: Object };
      for (const step of steps) {
        if (step === 1) a = { G: b.G };
        if (step === 2) b = { G: a.G.G };
        if (step === 3) a = { G: c.G };
        if (step === 4) c = { G: a.G.G };
      }
      a.G.groupBy(list, fn);
    `,
  ],
  [
    'es.promise.all',
    `
      let b = { Y: unknown };
      const d = { X: { get K() { return w; }, H: Promise } };
      const m = d.X;
      if (replace) b = { Y: m.H };
      const w = { Y: b.Y };
      const p1 = { K: w }, p2 = { K: p1.K }, p3 = { K: p2.K }, p4 = { K: p3.K };
      let x = { K: other };
      if (first) x = m;
      if (second) x = p4;
      x.K.Y.all(list);
    `,
  ],
]) {
  const outputs = await transformBoth(source, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: a distinct receiver read keeps ${ entry }`, code.includes(`core-js/modules/${ entry }`), true);
  }
}

// A saved read can precede a later write. An inherited getter can also run
// on two different receivers while the walk is following the same binding.
const saveSlot = `
  let box = { G: Math };
  const saved = box.G;
  function restore() { if (flag) box = { G: saved }; }
`;
for (const [label, source] of [
  ['earlier slot', `${ saveSlot } box.G = {}; restore();`],
  [
    'whole container restored from an earlier read',
    `
      let box = { G: Math };
      if (first) box.G = Object;
      const saved = box.G;
      function restore() { if (second) box = { G: saved }; }
      box.G = Object;
      restore();
    `,
  ],
  ['earlier constructor', `${ saveSlot } box.G = Object; restore();`],
  [
    'earlier getter',
    `
      let owner = Math;
      let box = { get G() { return owner; } };
      const saved = box.G;
      function restore() { if (flag) box = { G: saved }; }
      owner = Object;
      restore();
    `,
  ],
  [
    'inherited getter',
    `
      let proto = { get G() { return this.H; } };
      const first = { __proto__: proto, H: Math };
      function replace() { if (flag) proto = { get G() { return first.G; } }; }
      replace();
      const box = { __proto__: proto, H: Object };
    `,
  ],
  [
    'inherited static getter',
    `
      let Base = class { static get G() { return this.H; } };
      class First extends Base { static H = Math; }
      function replace() { if (flag) Base = class { static get G() { return First.G; } }; }
      replace();
      class Second extends Base { static H = Object; }
      const box = Second;
    `,
  ],
  [
    'copied destructured value in a pushed element',
    `
      let source = { G: Math };
      const { G: owner } = source;
      const cells = [];
      if (first) cells.push(cells?.[0]);
      if (second) cells.push((owner));
      source.G = Object;
      const box = { G: cells[1] };
    `,
  ],
  [
    'copied destructured value at a computed key',
    `
      let source = { G: Math };
      const { G: owner } = source;
      const box = {};
      if (first) box[k] = box.G;
      if (second) box[i] = owner;
      source.G = Object;
    `,
  ],
  [
    'copied destructured slot',
    `
      let source = { G: Math };
      const { G: owner } = source;
      const box = { G: Object };
      const saved = box.G;
      if (first) box.G = saved;
      if (second) box.G = owner;
      source.G = Object;
    `,
  ],
  [
    'copied destructured getter',
    `
      let value = Math;
      const source = { get G() { return value; } };
      const { G: owner } = source;
      let box = { G: Object };
      const saved = box.G;
      if (first) box.G = saved;
      if (second) box.G = owner;
      value = Object;
    `,
  ],
]) {
  for (const use of ['box.G.f16round(1);', 'const { G: { f16round } } = box; f16round(1);']) {
    const outputs = await transformBoth(`${ source }\n${ use }`, 'usage-global');
    for (const [emitter, code] of Object.entries(outputs)) {
      check(`${ emitter }: ${ label } keeps Math in ${ use }`, code.includes('core-js/modules/es.math.f16round'), true);
    }
  }
}

const nested = await transformBoth(`
  let inner = { G: Math };
  let outer = { G: inner };
  const saved = outer.G.G;
  function restore() { if (flag) outer = { G: { G: saved } }; }
  inner.G = Object;
  restore();
  outer.G.G.f16round(1);
`, 'usage-global');
for (const [emitter, code] of Object.entries(nested)) {
  check(`${ emitter }: a write to an inner slot keeps the earlier Math`, code.includes('core-js/modules/es.math.f16round'), true);
}

// A descriptor or path can be replaced by one of its own children. Count
// lookups even when the only effect below the repeated field is an escape.
for (const [label, source] of Object.entries({
  descriptor: `
    const c0 = { get: { get: {}, set: {} }, set: { get: {}, set: {} } };
    const value = flag ? c0.get : c0.set;
    c0.get = value.get;
    c0.set = value.set;
    c0.get.label = Map;
    c0.get.label = Set;
  `,
  path: `
    const c0 = { path: input };
    c0.path = c0.path.file_path || c0.path.path || c0.path.directory || c0.path.filename;
  `,
  mixed: `
    const c0 = { a: {}, x: { y: { z: { x: { y: {}, w: {} } } } } };
    c0.a = c0.x.y.z;
    c0.x.y.z.x = flag ? c0.a.x.y : c0.a.x.w;
    consume(c0.a.x.k);
  `,
  escape: `
    let c0 = { x: { p: { k: 1 }, q: { k: 1 } } };
    const value = flag ? c0.x.p : c0.x.q;
    c0 = { x: value };
    consume(c0.x.k);
  `,
})) {
  for (const emitter of ['babel', 'unplugin']) {
    const lookups = slotLookups(source, 'chain.mjs', emitter);
    check(`${ emitter }: bounded ${ label } propagation (${ lookups })`, lookups > 0 && lookups < 1000, true);
  }
}

// A shallow copy can preserve the entire tail of a growing path.
const throughCopy = `
  const c0 = [{ x: { left: {}, right: {} } }];
  const c1 = c0.slice();
  c0[0].x = flag ? c1[0].x.left : c1[0].x.right;
  c0[0].x.k = Map;
`;
for (const emitter of ['babel', 'unplugin']) {
  const lookups = slotLookups(throughCopy, 'chain.mjs', emitter);
  check(`${ emitter }: bounded copy propagation (${ lookups })`, lookups > 0 && lookups < 2000, true);
}

// Ending a cycle before the depth limit must still carry the statics
// of a constructor captured before the write, without losing a sibling.
const captured = await transformBoth(`
  const desc = { get: { get: { label: Map } }, set: { get: { label: Map } }, safe: Object };
  const value = flag ? desc.get : desc.set;
  const previous = value.get;
  const early = previous.label;
  desc.get = value.get;
  export const result = [early.groupBy(list, pick), desc.safe.values(data)];
`, 'usage-pure');
for (const [emitter, code] of Object.entries(captured)) {
  check(`${ emitter }: captured Map keeps groupBy`, code.includes('"@core-js/pure/actual/map"'), true);
  check(`${ emitter }: a cycle leaves the sibling named`, code.includes('@core-js/pure/actual/object/values'), true);
}

// Revisiting a field can also consume a path segment on each trip.
const shorter = await transformBoth(`
  const row = { nested: { deep: { sub: { sub: {} } } }, safe: Map };
  const holder = { ref: row.nested.deep };
  row.nested.deep.sub = holder.ref;
  holder.ref.sub.sub.x = 42;
  export const name = row.safe.name;
`, 'usage-pure');
for (const [emitter, code] of Object.entries(shorter)) {
  check(`${ emitter }: a shrinking path keeps the constructor entry`, code.includes('@core-js/pure/actual/map/constructor'), true);
}

// A single write can reach two paths of different lengths without a cycle.
for (const path of ['flag ? h.ref.p : h.ref.q.sub', 'flag ? h.ref.q.sub : h.ref.p']) {
  const source = `
    const row = { x: { z: { T: Object, p: {}, q: { sub: {} } } } };
    const z = row.x.z;
    const h = { ref: z };
    const alias = ${ path };
    alias.Y = Map;
  `;
  const pure = await transformBoth(`${ source } row.x.z.T.values(data);`, 'usage-pure');
  const global = await transformBoth(`${ source } row.x.z.T.groupBy(list, pick);`, 'usage-global');
  for (const [emitter, code] of Object.entries(pure)) {
    check(`${ emitter }: ${ path } keeps the adjacent static`, code.includes('@core-js/pure/actual/object/values'), true);
  }
  for (const [emitter, code] of Object.entries(global)) {
    check(`${ emitter }: ${ path } keeps Object.groupBy`, code.includes('es.object.group-by'), true);
    check(`${ emitter }: ${ path } does not write Map to T`, code.includes('es.map.group-by'), false);
  }
}

// The constructor can be held by the other end of the cycle, even
// when the last step back to it does not extend the path.
for (const links of [
  'c0.a = c0.x.b; c0.x = value.b;',
  'c0.a = c1.x.b; c1.x = value.b;',
  'c0.a = c1.x.y; c1.x.y = value.b;',
  'c0.a = c1.x; c1.x = c2.p.q; c2.p.q = value.b;',
]) {
  const outputs = await transformBoth(`
    const c0 = { a: { b: { label: Map } }, c: { d: { label: Map } }, x: {} };
    const c1 = { x: {} }, c2 = { p: {} };
    const value = flag ? c0.a : c0.c;
    const prev = flag ? value.b : value.d;
    const early = prev.label;
    ${ links }
    export const result = early.groupBy(list, pick);
  `, 'usage-pure');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: ${ links } retains Map.groupBy`, code.includes('"@core-js/pure/actual/map"'), true);
  }
}

// A computed path already ends in a wildcard. Adding another one
// would put the written constructor beyond the reach of a named read.
const computed = await transformBoth(`
  const c0 = { ref: null, a: { b: [{ p: {} }], c: {} }, u: {} };
  c0.ref = flag ? c0.a.b[k] : c0.a.c;
  c0.a.c = c0.ref.p;
  c0.u = c0.a.c;
  c0.ref.m = 1;
  c0.u.m = Map;
  export const result = c0.a.b[0].p.m.groupBy(list, pick);
`, 'usage-global');
for (const [emitter, code] of Object.entries(computed)) {
  check(`${ emitter }: an unknown index keeps Map.groupBy`, code.includes('es.map.group-by'), true);
}

// Reaching a cycle must neither extend an unknown key a second time
// nor merge a direct write to a different property of the same object.
const cyclic = `
  const c0 = { get: { get: {} }, set: { get: {} }, a: { b: [{ p: {} }] }, x: { y: { T: Object } } };
  const value = flag ? c0.get : c0.set;
  c0.get = value.get;
`;
for (const [source, expected] of [
  [
    'c0.ref = c0.a.b[k]; const w = { r: c0.ref.p }; w.r.m = Map; c0.a.b[0].p.m.groupBy(list, pick);',
    true,
  ],
  [
    'c0.h = c0.x.y; c0.h.Y = Map; c0.x.y.T.groupBy(list, pick);',
    false,
  ],
]) {
  const outputs = await transformBoth(cyclic + source, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: Map.groupBy after ${ source }`, code.includes('es.map.group-by'), expected);
    if (!expected) check(`${ emitter }: direct write keeps Object.groupBy`, code.includes('es.object.group-by'), true);
  }
}

// A holder outside the cycle still needs the original method when the
// conditional assignment is skipped.
const conditional = await transformBoth(`
  const c1 = { get: { get: { get: { Y: Array } } } };
  const c0 = { r: { get: { get: { Y: Array } } } };
  if (flag) c0.r = c1.get;
  for (let i = 0; i < 2; i++) c1.get = c1.get.get;
  c1.get.Y = 1;
  export const result = c0.r.get.get.Y.from([7]);
`, 'usage-pure');
for (const [emitter, code] of Object.entries(conditional)) {
  check(`${ emitter }: conditional holder keeps Array.from`, code.includes('@core-js/pure/actual/array/from'), true);
}

// Returning through a wider path after consuming part of the old one
// is finite, even if both paths start with the same child.
const finite = await transformBoth(`
  const c0 = {
    a: { t: { d: {}, e: { f: { g: {} } } } },
    b: { c: { t: { d: {}, e: { f: { g: {} } } } } },
    x: { z: { T: Object, p: {} } },
  };
  c0.b.c.t.d = c0.a.t.e.f.g;
  c0.a = c0.b.c;
  c0.a.t.d.k = 1;
  const z = c0.x.z;
  const h = { ref: z };
  const p = h.ref.p;
  const g = { ref: p };
  g.ref.Y = Map;
  export const result = c0.x.z.T.values({ a: 7 });
`, 'usage-pure');
for (const [emitter, code] of Object.entries(finite)) {
  check(`${ emitter }: a finite rewrite needs no fallback`, code.includes('@core-js/pure/actual/instance/values'), false);
  check(`${ emitter }: a finite rewrite keeps Object.values`, code.includes('@core-js/pure/actual/object/values'), true);
}

const sibling = await transformBoth(`
  const c0 = { b: { c: { t: { d: {}, e: { f: {} } } } }, safe: Object };
  const h = { ref: c0.b.c };
  c0.b.c.t.d = h.ref.t.e.f;
  h.ref.t.d.x = Map;
  export const result = c0.safe.groupBy(list, pick);
`, 'usage-global');
for (const [emitter, code] of Object.entries(sibling)) {
  check(`${ emitter }: a finite rewrite keeps Object.groupBy`, code.includes('es.object.group-by'), true);
  check(`${ emitter }: a finite rewrite leaves Map in x`, code.includes('es.map.group-by'), false);
}

// Copies can consume a path segment. An empty property name leaves
// a zero-length tail, which still belongs to the matched prefix.
for (const [label, source] of Object.entries({
  copy: `
    const c0 = { b: { c: { d: [{ x: 1 }], T: Object } }, safe2: Map };
    const h = { p: { d: [{ x: 1 }], e: { f: c0.b.c.d.slice() } } };
    if (flag) h.p = c0.b.c;
    h.p.d[0].x = `,
  emptyKey: `
    const c0 = { b: { c: { d: {}, e: { f: {} }, T: Object } }, safe2: Map };
    const h = { ref: c0.b.c };
    c0.b.c.d = h.ref.e.f;
    h.ref.d[''] = `,
})) {
  const pure = await transformBoth(`${ source }1; export const result = c0.safe2.name;`, 'usage-pure');
  const global = await transformBoth(`${ source }Map; export const result = c0.b.c.T.groupBy(list, pick);`, 'usage-global');
  for (const [emitter, code] of Object.entries(pure)) {
    check(`${ emitter }: ${ label } keeps the constructor entry`, code.includes('@core-js/pure/actual/map/constructor'), true);
  }
  for (const [emitter, code] of Object.entries(global)) {
    check(`${ emitter }: ${ label } keeps Object.groupBy`, code.includes('es.object.group-by'), true);
    check(`${ emitter }: ${ label } leaves Map in the written field`, code.includes('es.map.group-by'), false);
  }
}

// slice(1) changes index 1 to 0 without changing the tail length.
const shifted = await transformBoth(`
  const c0 = { b: { c: [{}, {}] }, safe: Map };
  const h = { p: [{ f: c0.b.c.slice(1) }, {}] };
  if (flag) h.p = c0.b.c;
  h.p[1].x = 1;
  export const result = new c0.safe();
`, 'usage-pure');
for (const [emitter, code] of Object.entries(shifted)) {
  check(`${ emitter }: a shifted index keeps the constructor entry`, code.includes('@core-js/pure/actual/map/constructor'), true);
}

// Without a constructor entry, pure must guard the static method itself.
for (const [owner, method, entry] of [
  ['Array', 'from', 'array/from'],
  ['Object', 'values', 'object/values'],
  ['Object', 'groupBy', 'object/group-by'],
  ['Math', 'f16round', 'math/f16round'],
]) {
  const outputs = await transformBoth(`
    const c0 = { get: { get: { label: ${ owner } } } };
    const c1 = { get: { get: {} } };
    const prev = c0.get.get;
    const early = prev.label;
    c0.get = c1.get.get;
    c1.get = c0.get;
    export const result = early.${ method }(data, pick);
  `, 'usage-pure');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: reverse link keeps ${ owner }.${ method }`, code.includes(`@core-js/pure/actual/${ entry }`), true);
  }
}

// Overflow on an unknown key must not hide a new, named write even
// after an intermediate wrapper has already lengthened its path.
for (const count of [64, 65]) for (const ref of ['h.inner.ref', 'g.ref']) {
  const keys = Array.from({ length: count }, (_, i) => `k${ i }`);
  const outputs = await transformBoth(`
    const row = { x: { z: { w: { T: Object } } } };
    const h = { inner: { ref: row.x.z.w } };
    const g = { ref: h.inner.ref };
    export function fill(${ keys.join(', ') }) {
      ${ keys.map(key => `row.x.z.w[${ key }] = Object;`).join('\n') }
    }
    ${ ref }.Y = Map;
    export const picked = row.x.z.w.T.groupBy;
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: ${ count } writes via ${ ref } keep Object.groupBy`, code.includes('es.object.group-by'), true);
    check(`${ emitter }: ${ count } writes via ${ ref } leave Map in Y`, code.includes('es.map.group-by'), false);
  }
}

// Repeating a write past the site limit must not reopen a cycle.
const dense = `
  const c0 = { a: {}, b: {}, c: {}, d: {}, e: {} };
  const v = a ? c0.a : b ? c0.b : c ? c0.c : d ? c0.d : c0.e;
  if (v) {
    c0.a = v.a;
    c0.b = v.b;
    c0.c = v.c;
    c0.d = v.d;
    c0.e = v.e;
  }
  ${ 'c0.a.label = Map;'.repeat(65) }
  c0.a.label = Set;
`;
for (const emitter of ['babel', 'unplugin']) {
  const lookups = slotLookups(dense, 'chain.mjs', emitter);
  check(`${ emitter }: propagation past the write ceiling (${ lookups })`, lookups > 0 && lookups < 160_000, true);
}

// Re-reading a written slot must not expand the same cross-writes at every visit.
for (const depth of [2, 4, 5]) for (const [suffix, copyField] of [
  ['', false],
  ['.H', true],
  ['.H', false],
]) {
  const value = suffix ? '{ H: Array }' : 'Array';
  const lines = [`const c0 = { G: ${ value } }, c1 = { G: ${ value } };`];
  for (let i = 0; i < depth; i++) {
    lines.push(copyField
      ? `if (f${ i }) c0.G = { H: c1.G.H }; if (g${ i }) c1.G = { H: c0.G.H };`
      : `if (f${ i }) c0.G = c1.G; if (g${ i }) c1.G = c0.G;`);
  }
  lines.push(`c0.G${ suffix }.from(list);`);
  const lookups = slotLookups(lines.join('\n'));
  check(`cross-writes to G${ suffix } via ${ copyField ? 'field' : 'value' } at ${ depth } levels (${ lookups })`, lookups > 0 && lookups <= 80 * depth ** 2, true);
}

// With both branches taken the original object sees a write through a.G
// before the exchange, but a write after the exchange lands on b's object.
for (const early of [true, false]) {
  const outputs = await transformBoth(`
    const a = { G: { H: ${ early ? 'Math' : 'Object' } } }, b = { G: { H: Object } };
    const saved = a.G;
    ${ early ? '' : 'a.G.H = Math;' }
    if (first) a.G = b.G;
    if (second) b.G = a.G;
    ${ early ? 'a.G.H = Object;' : '' }
    saved.H.f16round(1);
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: saved object with ${ early ? 'initial' : 'written' } H`, code.includes('core-js/modules/es.math.f16round'), true);
  }
}

// Copies made before the exchange still carry the original constructor.
for (const setup of [
  'const a = {}, b = {}; a.G = Math; b.G = Array;',
  'const M = Math; const a = { G: M, n: 0 }, b = { G: Array };',
]) {
  const outputs = await transformBoth(`
    ${ setup }
    const saved = a.G;
    if (first) a.G = b.G;
    if (second) b.G = a.G;
    saved.f16round(1);
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: earlier read of ${ setup }`, code.includes('core-js/modules/es.math.f16round'), true);
  }
}

// A second property, a later initializer or a saved value must not make
// the same two slots expand all their writes on every trip around a cycle.
for (const [label, setup, save, filename] of [
  ['another property', 'const c0 = { G: Array, n: 0 }, c1 = { n: 0, G: Array };'],
  ['later initializer', 'const c0 = {}, c1 = {}; c0.G = Array; c1.G = Array;'],
  ['local initializer', 'const A = Array; const c0 = { G: A }, c1 = { G: A };'],
  ['saved values', 'const c0 = { G: Array }, c1 = { G: Array };', true],
  ['wrapped object', 'const c0 = ({ G: Array }), c1 = ({ G: Array });'],
  ['wrapped property', 'const c0 = { G: (Array) }, c1 = { G: (Array) };'],
  ['wrapped alias', 'const A = (Array); const c0 = { G: A }, c1 = { G: A };'],
  ['wrapped saved values', 'const c0 = { G: Array }, c1 = { G: Array };', 'wrapped'],
  ['cast', 'const c0 = {} as Record<string, any>, c1 = {} as Record<string, any>; c0.G = Array; c1.G = Array;', false, 'chain.ts'],
]) {
  for (const depth of [2, 4]) {
    const lines = [setup];
    for (let i = 0; i < depth; i++) {
      if (save) lines.push(save === 'wrapped'
        ? `const a${ i } = (c0.G), b${ i } = (c1.G);`
        : `const a${ i } = c0.G, b${ i } = c1.G;`);
      const left = save ? `a${ i }` : 'c0.G';
      const right = save ? `b${ i }` : 'c1.G';
      lines.push(`if (f${ i }) c0.G = ${ right }; if (g${ i }) c1.G = ${ left };`);
    }
    lines.push('c0.G.from(list);');
    for (const emitter of ['babel', 'unplugin']) {
      const lookups = slotLookups(lines.join('\n'), filename, emitter);
      check(`${ emitter }: cross-writes with ${ label } at ${ depth } levels (${ lookups })`, lookups > 0 && lookups <= 80 * depth ** 2, true);
    }
  }
}

finish();
