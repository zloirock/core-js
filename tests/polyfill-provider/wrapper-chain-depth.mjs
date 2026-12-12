// A write through a chain of wrappers re-homes onto the container the chain ends at one wrapper level per round,
// and a chain longer than the rounds the census takes names nothing past them: the containers its records would
// still reach are left unnamed instead of serving their literal's stale slot. The chains below run through both
// emitters in both usage methods - within the ceiling, just past it and far past it - and the read off the chain's
// end owes the written constructor whichever way: usage-global loads its static, usage-pure leaves the read
// unserved and the constructor on the entry that carries its statics. A chain no record moves along stays named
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
      if (typeof key === 'string' && /^c\d+#\d+\./.test(key)) lookups++;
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
