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

const { check, checkDeep, finish } = createChecker('wrapper-chain-depth');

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

// Each branch reads the cell that it updates. Following every permutation of the writes
// used to exceed the lookup budget after just three branches.
for (const depth of [3, 6]) {
  const steps = Array.from({ length: depth }, (_, i) => `if (path[${ i }]) c0[0] = c0[0].left; else c0[0] = c0[0].right;`);
  const cursor = `
    export function walk(root, path) {
      const c0 = { cur: root };
      ${ steps.join('\n').replaceAll('c0[0]', 'c0.cur') }
      return c0.cur.v.at(0);
    }
  `;
  for (const emitter of ['babel', 'unplugin']) {
    const lookups = slotLookups(cursor, 'chain.mjs', emitter);
    check(`${ emitter }: object cursor at ${ depth } branches (${ lookups })`, lookups > 0 && lookups < 10_000, true);
  }
  const choices = steps.map((_, i) => `path[${ i }] ? c0[0].left : c0[0].right`);
  const threeArms = steps.map((_, i) => `
    if (path[${ i }] === 0) c0[0] = c0[0].left;
    else c0[0] = path[${ i }] === 1 ? c0[0].mid : c0[0].right;
  `);
  for (const [label, init, body, filename = 'chain.mjs'] of [
    ['parameter', 'const c0 = [root];', steps],
    ['empty wildcard', 'const c0 = [root]; c0[k] = {};', steps],
    ['filled wildcard', 'const c0 = [root]; c0[k] = {};', [...steps, 'c0[k].amount = c0[0].rate * weight;']],
    ['initialized wildcard', 'const c0 = [root];', [...steps, 'c0[k] = { amount: c0[0].rate * weight };']],
    ['alias', 'const input = root, c0 = [input];', steps],
    ['parentheses', 'const c0 = ([root]);', steps],
    ['cast', 'const c0 = [root] as any[];', steps, 'chain.ts'],
    ['ternary', 'const c0 = [root];', choices.map(choice => `c0[0] = ${ choice };`)],
    ['logical', 'const c0 = [root];', steps.map(() => 'c0[0] = c0[0].left || c0[0].right;')],
    ['stored choice', 'const c0 = [root];', choices.map((choice, i) => `const s${ i } = ${ choice }; c0[0] = s${ i };`)],
    ['last ternary', 'const c0 = [root];', [...steps.slice(0, -1), `c0[0] = ${ choices.at(-1) };`]],
    ['last logical', 'const c0 = [root];', [...steps.slice(0, -1), 'c0[0] = c0[0].left || c0[0].right;']],
    ['last stored choice', 'const c0 = [root];', [...steps.slice(0, -1), `const s = ${ choices.at(-1) }; c0[0] = s;`]],
    ['three arms', 'const c0 = [root];', threeArms],
    ['saved cell', 'const c0 = [root];', steps.map((step, i) => `const t${ i } = c0[0]; ${ step.replaceAll('c0[0].', `t${ i }.`) }`)],
    ['empty object', 'const c0 = [{}];', steps],
    ['forwarder', 'const c0 = [root];', steps.map(step => step.replaceAll(/c0\[0\]\.(?:left|right)/g, 'pass($&)'))],
  ]) {
    const source = `
      function pass(value) { return value; }
      export function walk(root, path) {
        ${ init }
        ${ body.join('\n') }
        return c0[0].v.at(0);
      }
    `;
    for (const emitter of ['babel', 'unplugin']) {
      const lookups = slotLookups(source, filename, emitter);
      check(`${ emitter }: ${ label } at ${ depth } branches (${ lookups })`, lookups > 0 && lookups < 10_000, true);
    }
    if (depth === 3 && label === 'stored choice') {
      const pure = await transformBoth(source, 'usage-pure');
      for (const [emitter, code] of Object.entries(pure)) {
        check(`${ emitter }: a stored choice still needs the pure at helper`, code.includes('@core-js/pure/actual/instance/at'), true);
      }
    }
  }
}

// A cursor can advance on its own or take the other cursor's position.
for (const [label, setup, lo, hi, advance] of [
  ['two fields', 'const c0 = { lo: a, hi: b };', 'c0.lo', 'c0.hi'],
  ['two objects', 'const c0 = { node: a }, c1 = { node: b };', 'c0.node', 'c1.node'],
  ['one root in two fields', 'const c0 = { lo: a, hi: a };', 'c0.lo', 'c0.hi', 'c0.lo = c0.lo.right; c0.hi = c0.hi.left;'],
  ['one root in two objects', 'const c0 = { x: a }, c1 = { y: a };', 'c0.x', 'c1.y', 'c0.x = c1.y.left; c1.y = c0.x.right;'],
]) {
  const steps = [0, 1, 2].map(i => advance ? `${ advance } ${ lo } = ${ hi }; ${ hi } = ${ lo };` : `
    if (left[${ i }]) ${ lo } = ${ lo }.right; else ${ lo } = ${ hi };
    if (right[${ i }]) ${ hi } = ${ hi }.left; else ${ hi } = ${ lo };
  `);
  for (const depth of [2, 3]) {
    const source = `export function walk(a, b, left, right) { ${ setup } ${ steps.slice(0, depth).join(' ') } return ${ advance ? lo : hi }.v.at(0); }`;
    for (const emitter of ['babel', 'unplugin']) {
      const lookups = slotLookups(source, 'chain.mjs', emitter);
      check(`${ emitter }: linked cursors on ${ label } at ${ depth } steps (${ lookups })`, lookups > 0 && lookups < 10_000, true);
    }
    if (depth === 3) {
      const global = await transformBoth(source, 'usage-global');
      const pure = await transformBoth(source, 'usage-pure');
      for (const emitter of ['babel', 'unplugin']) {
        check(`${ emitter }: ${ label } keep Array#at`, global[emitter].includes('core-js/modules/es.array.at'), true);
        check(`${ emitter }: ${ label } keep the pure at helper`, pure[emitter].includes('@core-js/pure/actual/instance/at'), true);
      }
    }
  }
}

// Distinct live steps can reach every shorter chain, but a chained store uses one navigation.
for (const [label, depth, steps, expected] of [
  ['deep literal', 8, 8, true],
  ['shorter literal', 2, 3, true],
  ['repeated store', 4, 3, false],
  ['dead step', 3, 3, false],
]) {
  const values = `${ '{ title: "level", next: '.repeat(depth) }{ v: Object }${ ' }'.repeat(depth) }`;
  const updates = Array.from({ length: steps }, (_, i) => {
    const condition = !i && label === 'dead step' ? 'false' : `flags[${ i }]`;
    const store = !i && label === 'repeated store' ? 'c0[0] = ' : '';
    return `if (${ condition }) { c0[0] = ${ store }c0[0].next; }`;
  });
  const source = `const c0 = [${ values }]; ${ updates.join('\n') } use(c0[0].v.groupBy(list, pick));`;
  if (depth === 8) for (const emitter of ['babel', 'unplugin']) {
    const lookups = slotLookups(source, 'chain.mjs', emitter);
    check(`${ emitter }: repeated literal steps (${ lookups })`, lookups > 0 && lookups < 10_000, true);
  }
  for (const [emitter, code] of Object.entries(await transformBoth(source, 'usage-global'))) {
    check(`${ emitter }: ${ label } reaches Object`, code.includes('es.object.group-by'), expected);
  }
}

// A getter can depend on which assignment read the slot. A second name reached later
// also needs the full walk, even when the trial has already seen the first one.
for (const [label, value, helper = ''] of [
  ['two names', '{ a: { v: Object, a: { v: Map } } }'],
  ['logical getter', '{ q: Object, a: { a: { a: { get v() { return pick(); } } } } }', 'function pick() { return c0[0].q || Map; }'],
  ['nullish getter', '{ q: Object, a: { a: { a: { get v() { return pick(); } } } } }', 'function pick() { return c0[0].q ?? Map; }'],
]) {
  const outputs = await transformBoth(`
    const c0 = [${ value }];
    if (path[0]) c0[0] = c0[0].a;
    if (path[1]) c0[0] = c0[0].a;
    if (path[2]) c0[0] = c0[0].a;
    use(c0[0].v.groupBy([42], String));
    ${ helper }
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: ${ label } keeps Map`, code.includes('es.map.group-by'), true);
    check(`${ emitter }: ${ label } keeps Object`, code.includes('es.object.group-by'), true);
  }
}

// A call may return a mutated argument, and a mutator may move a constructor into the first slot.
for (const [label, init, update, setup = ''] of [
  ['shared field', '[root]', 'c0[0].right.left = { v: Map }; if (flag) c0[0] = { right: root.rate * root.weight };'],
  ['neighbor slot', '[root, { amount: root.rate * root.weight }]', 'c0[1].left = { v: Map }; if (flag) c0[0] = c0[1];'],
  ['unknown key', '[root]', 'c0[flag] = {}; c0[0].right.left = { v: Map };'],
  ['returned argument', '[root]', 'if (flag) c0[0] = patch({ v: Object });', 'function patch(obj) { obj.v = Map; return obj; }'],
  ['reordered array', '[root, { v: Map }]', 'c0.reverse();'],
  ['initial choice', '[flag ? root : { left: { v: Map } }]', ''],
]) {
  const outputs = await transformBoth(`
    ${ setup }
    export function walk(root, flag, path) {
      const c0 = ${ init };
      if (path[0]) c0[0] = c0[0].right;
      if (path[1]) c0[0] = c0[0].left;
      ${ update }
      if (path[2]) c0[0] = c0[0].right;
      if (path[3]) c0[0] = c0[0].left;
      return c0[0].v.groupBy([42], String);
    }
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: ${ label } can supply Map`, code.includes('es.map.group-by'), true);
  }
}

// A different source in just one arm can supply the only constructor. Its own v is
// missing, so the walk must still follow left.v through the next assignment.
const splitSource = await transformBoth(`
  const leaf = { left: { v: Map } };
  export function walk(root, a, b, c, d) {
    const c0 = [root];
    if (a) c0[0] = c ? c0[0].left : leaf;
    if (b) c0[0] = c0[0].left;
    if (c) c0[0] = c0[0].right;
    if (d) c0[0] = c0[0].left;
    return c0[0].v.groupBy([42], String);
  }
`, 'usage-global');
for (const [emitter, code] of Object.entries(splitSource)) {
  check(`${ emitter }: a branch installs a different source`, code.includes('es.map.group-by'), true);
}

// A final choice can install the constructor itself, with no remaining property to read.
const directChoice = await transformBoth(`
  export function walk(root, path, flag) {
    const c0 = [root];
    if (path[0]) c0[0] = c0[0].left; else c0[0] = c0[0].right;
    if (path[1]) c0[0] = c0[0].left; else c0[0] = c0[0].right;
    c0[0] = flag ? c0[0].left : Map;
    return c0[0].groupBy([42], String);
  }
`, 'usage-global');
for (const [emitter, code] of Object.entries(directChoice)) {
  check(`${ emitter }: a leaf choice can install Map`, code.includes('es.map.group-by'), true);
}

// A saved cell can still lead to a constructor through its original element.
const savedCell = await transformBoth(`
  export function walk(path) {
    const c0 = [{ left: { v: Map } }];
    const saved = c0[0];
    if (path[0]) c0[0] = saved.left;
    if (path[1]) c0[0] = c0[0].right;
    if (path[2]) c0[0] = c0[0].left;
    if (path[3]) c0[0] = c0[0].right;
    return saved.left.v.groupBy([42], String);
  }
`, 'usage-global');
for (const [emitter, code] of Object.entries(savedCell)) {
  check(`${ emitter }: a saved element keeps its own Map`, code.includes('es.map.group-by'), true);
}

// A failed shortcut must leave both reachable alternatives intact.
const nestedSources = await transformBoth(`
  const c0 = [{ left: { right: { v: Map } }, right: { left: { v: Object } } }];
  if (a) c0[0] = c0[0].left;
  if (b) c0[0] = c0[0].right;
  if (c) c0[0] = c0[0].left;
  if (d) c0[0] = c0[0].right;
  use(c0[0].v.groupBy(items, pick));
`, 'usage-global');
for (const [emitter, code] of Object.entries(nestedSources)) {
  const imports = code.match(/es\.(?:map|object)\.group-by/g);
  checkDeep(`${ emitter }: both branches remain reachable`, imports, ['es.object.group-by', 'es.map.group-by']);
}

// A write to a child slot under the cell must remain visible when a branching assignment
// later selects a path back through that key.
for (const [label, setup, branch] of [
  ['ternary', 'c0[0].left = { v: Map };', 'k[3] ? c0[0].left : c0[0].right'],
  ['logical or', 'c0[0].left = { v: Map };', 'c0[0].left || c0[0].right'],
  ['nullish', 'c0[0].left = { v: Map };', 'c0[0].right ?? c0[0].left'],
  ['logical and', 'c0[0].left = { v: Map };', 'c0[0] && c0[0].left'],
  ['forwarded ternary', 'c0[0].left = { v: Map };', 'pass(k[3] ? c0[0].left : c0[0].right)'],
  ['aliased cell write', 'const ref = c0[0]; ref.left = { v: Map };', 'k[3] ? c0[0].left : c0[0].right'],
]) {
  const outputs = await transformBoth(`
    function pass(value) { return value; }
    export function walk(root, k) {
      const c0 = [root];
      ${ setup }
      if (k[0]) c0[0] = ${ branch };
      if (k[1]) c0[0] = c0[0].left;
      if (k[2]) c0[0] = c0[0].right;
      if (k[4]) c0[0] = c0[0].left;
      return c0[0].v.groupBy([42], String);
    }
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: deep child write survives ${ label } branch`, code.includes('es.map.group-by'), true);
  }
}

// A deeper write under a nested literal cell still reaches the read through plain steps.
const nestedLiteralWrite = await transformBoth(`
  export function walk(k) {
    const c0 = [{ left: {}, right: {}, mid: {} }];
    c0[0].left.right = { v: Map };
    if (k[0]) c0[0] = c0[0].left;
    if (k[1]) c0[0] = c0[0].right;
    if (k[2]) c0[0] = c0[0].mid;
    return c0[0].v.groupBy([42], String);
  }
`, 'usage-global');
for (const [emitter, code] of Object.entries(nestedLiteralWrite)) {
  check(`${ emitter }: nested literal child write keeps Map`, code.includes('es.map.group-by'), true);
}

// Writing an unrelated key under the cell does not disable the shortcut on left/right steps.
const unrelatedChildWrite = `
  export function walk(root, path) {
    const c0 = [root];
    c0[0].tag = { v: Map };
    ${ Array.from({ length: 6 }, (_, i) => `c0[0] = path[${ i }] ? c0[0].left : c0[0].right;`).join('\n') }
    return c0[0].v.at(0);
  }
`;
for (const emitter of ['babel', 'unplugin']) {
  const lookups = slotLookups(unrelatedChildWrite, 'chain.mjs', emitter);
  check(`${ emitter }: unrelated child write stays bounded (${ lookups })`, lookups > 0 && lookups < 10_000, true);
}

// Re-entering a written container cell through a saved alias must cut the cycle
// without losing constructor candidates or colliding with a function named `open`.
for (const [label, fnName, setup, write, read] of [
  ['ternary', 'walk', '', 'flag ? t : Map', 't'],
  ['logical or', 'walk', '', 't || Map', 't'],
  ['nullish', 'walk', '', 't ?? Map', 't'],
  ['closure', 'walk', 'const get = () => t;', 'flag ? t : Map', 'get()'],
  ['function named open', 'open', '', 'flag ? t : Map', 't'],
]) {
  const outputs = await transformBoth(`
    export function ${ fnName }(root, c, flag) {
      const c0 = [root], t = c0[0];
      ${ setup }
      if (c) c0[0] = t.left;
      c0[0] = ${ write };
      return ${ read }.groupBy([42], String);
    }
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: cyclic cell alias (${ label }) keeps Map`, code.includes('es.map.group-by'), true);
  }
}

// A direct read after a self-referential overwrite and a class static cycle keep both constructors.
for (const [label, source] of [
  [
    'direct read after overwrite',
    `
      export function walk(c, f) {
        const c0 = [Map];
        if (c) c0[0] = Object;
        const t = c0[0];
        c0[0] = f ? t : Object;
        const u = c0[0];
        return u.groupBy([42], String);
      }
    `,
  ],
  [
    'class static field cycle',
    `
      export class C {
        static s = Map;
        static run(c, f, g) {
          if (c) C.s = Set;
          const t = C.s;
          C.s = f ? t : Object;
          const u = C.s;
          return (g ? u : Array).groupBy([42], String);
        }
      }
    `,
  ],
]) {
  const outputs = await transformBoth(source, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: ${ label } keeps Map`, code.includes('es.map.group-by'), true);
    check(`${ emitter }: ${ label } keeps Object`, code.includes('es.object.group-by'), true);
  }
}

// Distinct aliases of the same cell across branching writes must stay bounded instead of
// expanding write orders factorially.
for (const [label, depth, step] of [
  ['self-branching saved cell', 3, i => `const t${ i } = c0[0]; c0[0] = path[${ i }] ? t${ i }.left : t${ i };`],
  ['self-branching saved cell', 6, i => `const t${ i } = c0[0]; c0[0] = path[${ i }] ? t${ i }.left : t${ i };`],
  ['distinct aliases to Map', 6, i => `const t${ i } = c0[0]; c0[0] = path[${ i }] ? t${ i } : Map;`],
]) {
  const source = `
    export function walk(root, path) {
      const c0 = [root];
      ${ Array.from({ length: depth }, (_, i) => step(i)).join('\n') }
      return c0[0].groupBy([42], String);
    }
  `;
  for (const emitter of ['babel', 'unplugin']) {
    const lookups = slotLookups(source, 'chain.mjs', emitter);
    check(`${ emitter }: ${ label } at ${ depth } steps (${ lookups })`, lookups > 0 && lookups < 10_000, true);
  }
}

// Branches that either step to a child or keep the current cell, and saved-cell conditions
// reading a child property, must stay within the lookup budget at both 3 and 6 steps.
for (const depth of [3, 6]) {
  for (const [label, step] of [
    ['stay ternary', i => `c0[0] = path[${ i }] ? c0[0].left : c0[0];`],
    ['stay logical or', () => 'c0[0] = c0[0].left || c0[0];'],
    ['saved stay ternary', i => `const t${ i } = c0[0]; c0[0] = path[${ i }] ? t${ i }.left : t${ i };`],
    ['saved stay if/else', i => `const t${ i } = c0[0]; if (path[${ i }]) c0[0] = t${ i }.left; else c0[0] = t${ i };`],
    ['saved child condition', i => `const t${ i } = c0[0]; if (t${ i }.left.active) c0[0] = t${ i }.left; else c0[0] = t${ i }.right;`],
    ['saved child condition stay', i => `const t${ i } = c0[0]; c0[0] = t${ i }.left.active ? t${ i }.left : t${ i };`],
    ['leave nullish', () => 'c0[0] = c0[0].left ?? null;'],
    ['leave empty object', i => `c0[0] = path[${ i }] ? c0[0].left : {};`],
    ['leave param', i => `if (path[${ i }]) c0[0] = c0[0].left; else c0[0] = root;`],
    [
      'mixed saved logical and three arms',
      i => i < depth - 1
        ? `const t${ i } = c0[0]; c0[0] = t${ i }.left || t${ i }.right;`
        : `if (path[${ i }] === 0) c0[0] = c0[0].left; else c0[0] = path[${ i }] === 1 ? c0[0].mid : c0[0].right;`,
    ],
  ]) {
    const source = `
      export function walk(root, path) {
        const c0 = [root];
        ${ Array.from({ length: depth }, (_, i) => step(i)).join('\n') }
        return c0[0].v.at(0);
      }
    `;
    for (const emitter of ['babel', 'unplugin']) {
      const lookups = slotLookups(source, 'chain.mjs', emitter);
      check(`${ emitter }: ${ label } at ${ depth } steps (${ lookups })`, lookups > 0 && lookups < 10_000, true);
    }
  }
  const fallbackSource = `
    export function walk(root, fallback, path) {
      const c0 = [root || fallback];
      ${ Array.from({ length: depth }, (_, i) => `if (path[${ i }]) c0[0] = c0[0].left; else c0[0] = c0[0].right;`).join('\n') }
      return c0[0].v.at(0);
    }
  `;
  for (const emitter of ['babel', 'unplugin']) {
    const lookups = slotLookups(fallbackSource, 'chain.mjs', emitter);
    check(`${ emitter }: branching initial element at ${ depth } steps (${ lookups })`, lookups > 0 && lookups < 10_000, true);
  }
}

// A branching initial element or a mutated object arm must still refuse the trial and keep its polyfill.
for (const [label, source] of [
  [
    'branching initial element with constructor arm',
    `export function walk(root, path) {
      const c0 = [root || { left: { v: Map } }];
      if (path[0]) c0[0] = c0[0].left;
      if (path[1]) c0[0] = c0[0].left;
      if (path[2]) c0[0] = c0[0].left;
      return c0[0].v.groupBy([42], String);
    }`,
  ],
  [
    'mutated empty object arm',
    `export function walk(root, path) {
      const empty = {};
      empty.v = Map;
      const c0 = [root];
      c0[0] = path[0] ? c0[0].left : empty;
      c0[0] = path[1] ? c0[0].left : empty;
      c0[0] = path[2] ? c0[0].left : empty;
      c0[0] = path[3] ? c0[0].left : empty;
      return c0[0].v.groupBy([42], String);
    }`,
  ],
  [
    'inline non-empty object literal arm',
    `export function walk(root, path) {
      const c0 = [root];
      if (path[0]) c0[0] = { left: { v: Map } }; else c0[0] = c0[0].right;
      if (path[1]) c0[0] = c0[0].left;
      if (path[2]) c0[0] = c0[0].right;
      return c0[0].v.groupBy([42], String);
    }`,
  ],
]) {
  const outputs = await transformBoth(source, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: ${ label } keeps Map.groupBy`, code.includes('es.map.group-by'), true);
  }
}

// A loop alias that branches between the cell and another object must not be cut short during a trial.
{
  const outputs = await transformBoth(`
    export function walk(root, flag) {
      const c0 = [root];
      const leaf = { left: { v: Map }, right: { v: Object } };
      for (let i = 0; i < 2; i++) {
        const t = i ? c0[0] : leaf;
        if (i) return t.v.groupBy([42], String);
        c0[0] = t;
        if (flag) c0[0] = c0[0].left;
        else c0[0] = c0[0].right;
      }
    }
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: loop branching alias keeps Map.groupBy`, code.includes('es.map.group-by'), true);
    check(`${ emitter }: loop branching alias keeps Object.groupBy`, code.includes('es.object.group-by'), true);
  }
}

// A reassigned parameter at a branch leaf can still supply a static constructor,
// while direct writes of a reassigned parameter stay within the lookup budget.
for (const [ctor, moduleName] of [
  ['Object', 'es.object.group-by'],
  ['Map', 'es.map.group-by'],
]) {
  const outputs = await transformBoth(`
    export function walk(root, flag, fallback) {
      if (!fallback) fallback = ${ ctor };
      const c0 = [root];
      if (flag) c0[0] = c0[0].left;
      else c0[0] = c0[0].right;
      c0[0] = c0[0] || fallback;
      return c0[0].groupBy([42], String);
    }
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: reassigned fallback parameter keeps ${ ctor }.groupBy`, code.includes(moduleName), true);
  }
  const stayAfterNullOutputs = await transformBoth(`
    export function walk(root, path, fallback) {
      fallback ||= ${ ctor };
      const c0 = [root || fallback];
      if (path[0]) c0[0] = c0[0].left; else c0[0] = c0[0];
      if (path[1]) c0[0] = c0[0].right;
      fallback = null;
      return c0[0].groupBy([42], String);
    }
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(stayAfterNullOutputs)) {
    check(`${ emitter }: stay-in-place before fallback clear keeps ${ ctor }.groupBy`, code.includes(moduleName), true);
  }
  for (const [label, capture] of [
    ['const copy', 'const tmp = fallback;'],
    ['let copy', 'let tmp = fallback;'],
    ['iife copy', 'const tmp = (() => fallback)();'],
    ['identity iife copy', 'const tmp = (v => v)(fallback);'],
  ]) {
    const copyOutputs = await transformBoth(`
      export function walk(root, flag, fallback) {
        fallback ||= ${ ctor };
        ${ capture }
        const c0 = [root];
        if (flag) c0[0] = c0[0].left;
        else c0[0] = c0[0].right;
        fallback = null;
        c0[0] = c0[0] || tmp;
        return c0[0].groupBy([42], String);
      }
    `, 'usage-global');
    for (const [emitter, code] of Object.entries(copyOutputs)) {
      check(`${ emitter }: reassigned parameter ${ label } before clear keeps ${ ctor }.groupBy`, code.includes(moduleName), true);
    }
  }
}
for (const [label, source] of [
  [
    'reassigned param direct write at 6 steps',
    `export function walk(root, fallback, path) {
      root ||= fallback;
      const c0 = [root];
      ${ Array.from({ length: 6 }, (_, i) => `if (path[${ i }]) c0[0] = c0[0].left; else c0[0] = root;`).join('\n') }
      return c0[0].v.at(0);
    }`,
  ],
  [
    'reassigned param logical fallback at 3 steps',
    `export function walk(root, fb, path) {
      fb ||= {};
      const c0 = [root];
      ${ Array.from({ length: 3 }, (_, i) => `if (path[${ i }]) c0[0] = c0[0].left; else c0[0] = c0[0].right;`).join('\n') }
      c0[0] = c0[0] || fb;
      return c0[0].v.at(0);
    }`,
  ],
  [
    'reassigned param logical fallback at 6 steps',
    `export function walk(root, fb, path) {
      fb ||= {};
      const c0 = [root];
      ${ Array.from({ length: 6 }, (_, i) => `if (path[${ i }]) c0[0] = c0[0].left; else c0[0] = c0[0].right;`).join('\n') }
      c0[0] = c0[0] || fb;
      return c0[0].v.at(0);
    }`,
  ],
  [
    'reassigned param ternary leaf at 3 steps',
    `export function walk(root, fallback, path) {
      root ||= fallback;
      const c0 = [root];
      if (path[0]) c0[0] = c0[0].left; else c0[0] = c0[0].right;
      if (path[1]) c0[0] = c0[0].left; else c0[0] = c0[0].right;
      c0[0] = path[2] ? c0[0].left : root;
      return c0[0].v.at(0);
    }`,
  ],
  [
    'reassigned param ternary leaf at 6 steps',
    `export function walk(root, fallback, path) {
      root ||= fallback;
      const c0 = [root];
      ${ Array.from({ length: 5 }, (_, i) => `if (path[${ i }]) c0[0] = c0[0].left; else c0[0] = c0[0].right;`).join('\n') }
      c0[0] = path[5] ? c0[0].left : root;
      return c0[0].v.at(0);
    }`,
  ],
  [
    'reassigned param saved alias at 6 steps',
    `export function walk(root, path) {
      root ||= {};
      const start = root;
      const c0 = [root];
      ${ Array.from({ length: 6 }, (_, i) => `if (path[${ i }]) c0[0] = c0[0].left; else c0[0] = start;`).join('\n') }
      return c0[0].v.at(0);
    }`,
  ],
  [
    'reassigned param saved alias ternary at 3 steps',
    `export function walk(root, fallback, path) {
      root ||= fallback;
      const start = root;
      const c0 = [root];
      if (path[0]) c0[0] = c0[0].left; else c0[0] = c0[0].right;
      if (path[1]) c0[0] = c0[0].left; else c0[0] = c0[0].right;
      c0[0] = path[2] ? c0[0].left : start;
      return c0[0].v.at(0);
    }`,
  ],
  [
    'reassigned param saved alias ternary at 6 steps',
    `export function walk(root, fallback, path) {
      root ||= fallback;
      const start = root;
      const c0 = [root];
      ${ Array.from({ length: 5 }, (_, i) => `if (path[${ i }]) c0[0] = c0[0].left; else c0[0] = c0[0].right;`).join('\n') }
      c0[0] = path[5] ? c0[0].left : start;
      return c0[0].v.at(0);
    }`,
  ],
  [
    'empty initial object stay-in-place at 6 steps',
    `export function walk(path) {
      const c0 = [{}];
      ${ Array.from({ length: 6 }, (_, i) => `if (path[${ i }]) c0[0] = c0[0].left; else c0[0] = c0[0];`).join('\n') }
      return c0[0].v.at(0);
    }`,
  ],
]) {
  for (const emitter of ['babel', 'unplugin']) {
    const lookups = slotLookups(source, 'chain.mjs', emitter);
    check(`${ emitter }: ${ label } (${ lookups })`, lookups > 0 && lookups < 10_000, true);
  }
}

// A direct write to the cell's own read key must remain visible across stay-in-place branches.
for (const [label, write] of [
  ['unconditional', 'c0[0].v = Map;'],
  ['conditional', 'if (g) c0[0].v = Map;'],
]) {
  const outputs = await transformBoth(`
    export function walk(root, path, g) {
      const c0 = [root];
      ${ write }
      c0[0] = path[0] ? c0[0].left : c0[0];
      c0[0] = path[1] ? c0[0].left : c0[0];
      c0[0] = path[2] ? c0[0].left : c0[0];
      c0[0] = path[3] ? c0[0].left : c0[0];
      return c0[0].v.groupBy([42], String);
    }
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: ${ label } direct v write survives stay-in-place branches`, code.includes('es.map.group-by'), true);
  }
}

// Usage-pure must also cut private static field cycles through a for-of head binding
// while preserving both constructor substitution (Map) and identity-guarded statics (Object).
for (const [ctor, entry, guard] of [
  ['Map', '"@core-js/pure/actual/map"', false],
  ['Object', '@core-js/pure/actual/object/group-by', true],
]) {
  const outputs = await transformBoth(`
    Set.from = () => {};
    export class C {
      static #s = {};
      static run(flag) {
        for (const t of [C.#s]) {
          C.#s = flag ? t : ${ ctor };
          return t.groupBy([42], String);
        }
      }
    }
  `, 'usage-pure');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: pure private static cycle keeps ${ ctor }`, code.includes(entry), true);
    if (guard) check(`${ emitter }: pure private static cycle guards ${ ctor }`, code.includes('=== Object'), true);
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

// Mutual slot writes, swaps through one or two temporaries, and indirect branches feeding
// a cycle stay within the lookup budget on both emitters while preserving static imports.
{
  const mutualLines = [
    'function g() { return c0.y; }',
    'let c0 = { x: Array }, c1 = { y: Array }, c2 = {};',
    'c2.y = g();',
    'c1 = c0.y.x;',
    'c0.x = c1.y.y;',
    'c2.y = c2.y.x;',
    'c2.y.x = c0.x;',
    'c1.x = { x: c2.y, y: c2.y.x };',
  ];
  const mutualShort = mutualLines.filter((_, index) => index !== 0 && index !== 2).join('\n');
  const mutualFull = mutualLines.join('\n');
  const swapStep = 'x = c0[0]; c0[0] = c0[1]; c0[1] = x;';
  const pairStep = 'x = c0[0]; y = c0[1]; c0[0] = y; c0[1] = x;';
  const fresh = Array.from({ length: 25 }, (_, i) => `x = c0[0]; const t${ i } = c0[1]; c0[0] = t${ i }; c0[1] = x;`).join(' ');
  const freshPairs = Array.from({ length: 25 }, (_, i) => `const s${ i } = c0[0], t${ i } = c0[1]; c0[0] = t${ i }; c0[1] = s${ i };`);
  const fill = Array.from({ length: 5 }, (_, i) => `c0[${ i }] = xs[${ i }];`).join(' ');
  // A sorting network reads several different pairs before selecting the minimum.
  const comparisons = [
    [0, 1],
    [3, 4],
    [2, 4],
    [2, 3],
    [1, 4],
    [0, 3],
    [0, 2],
    [1, 3],
    [1, 2],
  ].map(([i, j]) => `if (c0[${ i }].v[0] > c0[${ j }].v[0]) { x = c0[${ i }]; y = c0[${ j }]; c0[${ i }] = y; c0[${ j }] = x; }`).join('\n');
  const oneTemp = comparisons.replaceAll(/y = (?<rhs>c0\[\d+\]); (?<lhs>c0\[\d+\]) = y;/g, '$<lhs> = $<rhs>;');
  const pairs = '03 17 25 48 07 24 38 56 02 13 45 78 14 36 57 01 24 35 68 23 45 67 12 34 56'.split(' ');
  const destructured = pairs.map(([i, j]) => `if (c0[${ i }].v[0] > c0[${ j }].v[0]) { [c0[${ i }], c0[${ j }]] = [c0[${ j }], c0[${ i }]]; }`).join('\n');
  const tenPairs = '08 19 27 35 46 02 14 58 79 03 24 57 69 01 36 89 15 23 48 67 12 35 46 78 23 45 67 34 56'.split(' ');
  const compared = tenPairs.map(([i, j]) => `if (cmp(c0[${ i }], c0[${ j }]) > 0) { x = c0[${ i }]; c0[${ i }] = c0[${ j }]; c0[${ j }] = x; }`).join('\n');
  const swapObjStep = 'x = c0.a; c0.a = c0.b; c0.b = x;';
  const indArms = Array.from({ length: 10 }, (_, i) => `const u${ i + 1 } = flags[${ i }] ? z${ i }.p : z${ i }.q; const z${ i + 1 } = { p: u${ i + 1 }, q: u${ i + 1 } };`).join('\n');
  for (const [label, source, ceiling] of [
    ['mutual slot writes (short)', `${ mutualShort }\nuse(c2.y.from(xs));`, 20_000],
    ['mutual slot writes (full)', `${ mutualFull }\nuse(c2.y.from(xs));`, 45_000],
    ['swap6 array', `export function swap(a, b) { const c0 = [a, b]; let x; ${ swapStep.repeat(6) } return c0[0].v.at(0); }`, 5000],
    ['swap20 array', `export function swap(a, b) { const c0 = [a, b]; let x; ${ swapStep.repeat(20) } return c0[0].v.at(0); }`, 20_000],
    ['swap30 array', `export function swap(a, b) { const c0 = [a, b]; let x; ${ swapStep.repeat(30) } return c0[0].v.at(0); }`, 20_000],
    ['two temporaries', `export function swap(a, b) { const c0 = [a, b]; let x, y; ${ pairStep.repeat(6) } return c0[0].v.at(0); }`, 8000],
    [
      'two temporaries through a wrapper field',
      `export function swap(a, b) { const c0 = [a, b]; const c1 = { inner: c0 }; let x, y; ${ pairStep.repeat(6) } return c1.inner[0].v.at(0); }`,
      8000,
    ],
    [
      'two temporaries after push',
      `export function swap(a, b) { const c0 = []; c0.push({ v: a }, { v: b }); let x, y; ${ pairStep.repeat(6) } return c0[0].v.at(0); }`,
      1500,
    ],
    [
      'two temporaries after object writes',
      `export function swap(a, b) { const c0 = []; let x, y; c0[0] = { v: a }; c0[1] = { v: b }; ${ pairStep.repeat(6) } return c0[0].v.at(0); }`,
      8000,
    ],
    [
      'two temporaries past the queue attempt limit',
      `export function swap(a, b) { const c0 = [a, b]; let x, y; ${ pairStep.repeat(25) } return c0[0].v.at(0); }`,
      60_000,
    ],
    [
      'a fresh temporary at each swap',
      `export function swap(a, b) { const c0 = [a, b]; let x; ${ fresh } return c0[0].v.at(0); }`,
      70_000,
    ],
    [
      'two fresh temporaries after the queue attempt limit',
      `export function swap(a, b) { const c0 = [a, b]; ${ freshPairs.join(' ') } return c0[0].v.at(0); }`,
      50_000,
    ],
    [
      'nine inputs with destructured swaps',
      `export function sort(a, b, c, d, e, f, g, h, i) { const c0 = [a, b, c, d, e, f, g, h, i];\n${ destructured }\nreturn c0[0].v.at(0); }`,
      210_000,
    ],
    [
      'five inputs',
      `export function sort(a, b, c, d, e) { const c0 = [a, b, c, d, e]; let x, y;\n${ comparisons }\nreturn c0[0].v.at(0); }`,
      100_000,
    ],
    [
      'five inputs with the minimum copied to another array',
      `export function sort(a, b, c, d, e) { const c0 = [a, b, c, d, e]; let x, y;\n${ comparisons }\nconst c1 = []; c1[0] = c0[0]; return c1[0].v.at(0); }`,
      100_000,
    ],
    [
      'five inputs with the copied minimum read through an alias',
      `export function sort(a, b, c, d, e) { const c0 = [a, b, c, d, e]; let x, y;\n${ comparisons }\nconst c1 = []; c1[0] = c0[0]; const m = c1[0]; return m.v.at(0); }`,
      100_000,
    ],
    [
      'five inputs copied from an argument',
      `export function sort(xs) { const c0 = []; ${ fill } let x, y;\n${ comparisons }\nreturn c0[0].v.at(0); }`,
      100_000,
    ],
    [
      'five inputs with a sliding window',
      `export function sort(a, b, c, d, e) { const c0 = [a, b, c, d, e]; let x;\n${ oneTemp }\nc0.push(q); c0.shift(); return c0[2].v.at(0); }`,
      40_000,
    ],
    [
      'five inputs with a conditional step before swaps',
      `export function sort(a, b, c, d, e) { const c0 = [a, b, c, d, e]; let x; if (flag) c0[2] = c0[2].n;\n${ oneTemp }\nreturn c0[0].v.at(0); }`,
      150_000,
    ],
    [
      'five inputs with a conditional step after swaps',
      `export function sort(a, b, c, d, e) { const c0 = [a, b, c, d, e]; let x;\n${ oneTemp }\nif (flag) c0[1] = c0[1].n; return c0[0].v.at(0); }`,
      110_000,
    ],
    [
      'ten inputs with two late writes to the same slot',
      `export function sort(a, b, c, d, e, f, g, h, i, j, cmp, p, q) {
        const c0 = [a, b, c, d, e, f, g, h, i, j]; let x;
        ${ compared }
        if (p) c0[2] = c0[1];
        if (q) c0[2] = c0[3];
        return c0[0].at(0);
      }`,
      10_000,
    ],
    [
      'a cursor with a growing path',
      `const c0 = [{ a: { a: { a: { a: { a: { v: Object } } } } } }]; ${ Array.from({ length: 5 }, (_, i) => `if (path[${ i }]) c0[0] = c0[0].a;`).join(' ') } use(c0[0].v.groupBy(xs, fn));`,
      40_000,
    ],
    ['swap6 object', `export function swap(a, b) { const c0 = { a, b }; let x; ${ swapObjStep.repeat(6) } return c0.a.v.at(0); }`, 5000],
    ['indirect branches above mutual cycle', `${ mutualShort }\nconst z0 = { p: c2, q: c2 };\n${ indArms }\nu10.y.from(xs);`, 50_000],
  ]) {
    for (const emitter of ['babel', 'unplugin']) {
      const lookups = slotLookups(source, 'chain.mjs', emitter);
      check(`${ emitter }: ${ label } stays bounded (${ lookups })`, lookups > 0 && lookups < ceiling, true);
    }
  }
  const conditionalSwaps = 'if (flag) { x = c0[0]; c0[0] = c0[1]; c0[1] = x; } if (flag) { x = c0[1]; c0[1] = c0[0]; c0[0] = x; }';
  // The other arm can hold a constructor, even after the queue runs out of space or attempts.
  for (const [label, setup, read = 'c1.k', ceiling] of [
    [
      'repeated swaps',
      `const c0 = [a, b]; let x, y; ${ pairStep.repeat(5) } const c1 = { k: Map }; if (flag) c1.k = x;`,
    ],
    [
      'copied array swaps',
      `const c0 = [a, b]; let x, y; ${ pairStep.repeat(5) } const c1 = []; c1[0] = c0[0]; if (flag) c1[0] = Map;`,
      'c1[0]',
      23_000,
    ],
    [
      'a whole array stored after swaps',
      `const c0 = [a, b]; let x, y; ${ pairStep.repeat(5) } const c1 = []; c1[0] = c0; if (flag) c0[0] = Map;`,
      'c1[0][0]',
    ],
    [
      'a destructuring default before a swap',
      `const c0 = [a, b]; let { x = Map } = {}; c0[0] = x; ${ conditionalSwaps }`,
      'c0[0]',
    ],
    [
      'a loop binding before a swap',
      `const c0 = [Map, b]; for (var x of a) {} ${ conditionalSwaps }`,
      'c0[0]',
    ],
    [
      'swaps between constructors',
      `const c0 = [Object, Map]; let x, y; ${ pairStep.repeat(5) }`,
      'c0[0]',
      5000,
    ],
    [
      'swaps between constructors through fresh constants',
      `const c0 = [Object, Map]; ${ freshPairs.slice(0, 5).join(' ') }`,
      'c0[0]',
      5000,
    ],
    [
      'a reassigned temporary after swaps',
      `const c0 = [a, b]; let x, y; ${ pairStep.repeat(5) } x = Map; if (flag) c0[0] = x;`,
      'c0[0]',
    ],
    [
      'the queue limit',
      `const c1 = { k: a }; ${ 'if (flag) c1.k = a;'.repeat(4097) } if (flag) c1.k = Map;`,
    ],
    [
      'the queue attempt limit',
      `const s = { v: a }; const lastSource = { v: Map }; const c1 = { k: s }; ${ 'if (flag) s.v = a;'.repeat(181) } ${ 'if (flag) c1.k = s;'.repeat(181) } if (flag) c1.k = lastSource;`,
      'c1.k.v',
    ],
  ]) {
    const source = `export function select(a, b, flag) { ${ setup } return ${ read }.groupBy(xs, fn); }`;
    const selected = await transformBoth(source, 'usage-global');
    for (const [emitter, code] of Object.entries(selected)) {
      if (ceiling) {
        const lookups = slotLookups(source, 'chain.mjs', emitter);
        check(`${ emitter }: ${ label } stays bounded (${ lookups })`, lookups > 0 && lookups < ceiling, true);
      }
      check(`${ emitter }: Map.groupBy survives ${ label }`, code.includes('core-js/modules/es.map.group-by'), true);
    }
  }
  const mutualOutputs = await transformBoth(`${ mutualFull }\nexport const out = c2.y.from(xs);`, 'usage-global');
  for (const [emitter, code] of Object.entries(mutualOutputs)) {
    check(`${ emitter }: mutual slot writes preserve Array.from`, code.includes('core-js/modules/es.array.from'), true);
  }
}

// An extra source can supply a constructor even when all other writes just move the two cursors.
for (const [label, first, before, after] of [
  ['a parameter default', 'a = { v: Map }', '', ''],
  ['an arguments write', 'a', 'arguments[1].v = Map;', ''],
  ['a nested write', 'a', '', 'if (path[3]) r.lo = { left: { v: Map } }; if (path[4]) r.lo = r.lo.left;'],
  ['a getter', 'a', '', 'if (path[3]) r.lo = { get v() { return Map; } };'],
  ['a write after a guard', 'a', 'if (!a) return;', 'if (path[3]) r.lo = { v: Map };'],
]) {
  const outputs = await transformBoth(`
    export function walk(${ first }, b, path) {
      ${ before }
      const r = { lo: a, hi: b };
      if (path[0]) r.lo = r.lo.right;
      if (path[1]) r.lo = r.hi;
      if (path[2]) r.hi = r.hi.left; else r.hi = r.lo;
      ${ after }
      r.hi = r.lo;
      return r.hi.v.groupBy([42], String);
    }
  `, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    check(`${ emitter }: ${ label } supplies Map through a linked cursor`, code.includes('core-js/modules/es.map.group-by'), true);
  }
}

// Reusing a cut branch must not drop reachable constructors in either write order, nor collapse
// private static fields with same-named string keys or blur the 64-step receiver walk ceiling.
for (const [label, source, expected, forbidden = []] of [
  [
    'a later assignment supplies a constructor through the other cursor',
    `export function walk(a, b, path) {
       const r = { lo: a, hi: b };
       if (path[0]) r.lo = r.lo.right; else r.lo = r.hi;
       if (path[1]) r.hi = r.hi.left; else r.hi = r.lo;
       if (path[2]) r.lo = { v: Map };
       r.hi = r.lo;
       return r.hi.v.groupBy([42], String);
     }`,
    ['es.map.group-by'],
  ],
  [
    'a cursor can read a constructor from a getter on the other field',
    `export function walk(b, path) {
       const r = { get lo() { return { v: Map }; }, hi: b };
       if (path[0]) r.hi = r.hi.left;
       if (path[1]) r.hi = r.hi.right;
       r.hi = r.lo;
       return r.hi.v.groupBy([42], String);
     }`,
    ['es.map.group-by'],
  ],
  [
    'duplicate targets cannot stand in for a rest assignment',
    `export function walk(a, b, path) {
       const lo = { node: a }, hi = { node: b };
       if (path[0]) lo.node = lo.node.right; else lo.node = hi.node;
       if (path[1]) hi.node = hi.node.left; else hi.node = lo.node;
       (path[2] ? lo : lo).node = hi.node;
       ({ ...lo.node } = { v: Map });
       hi.node = lo.node;
       return hi.node.v.groupBy([42], String);
     }`,
    ['es.map.group-by'],
  ],
  [
    'a cursor can enter a sibling with its own child write',
    `export function walk(path) {
       const p = { cur: null, start: {} };
       p.start.left = { v: Array };
       if (path[0]) p.cur = p.start;
       if (path[1]) p.cur = p.cur.left;
       if (path[2]) p.cur = p.cur.right;
       return p.cur.v.from([1]);
     }`,
    ['es.array.from'],
  ],
  [
    'a cursor can reach a write below its initial child',
    `export function walk(path) {
       const p = { cur: { left: {}, right: {} } };
       p.cur.left.right = { v: Array };
       if (path[0]) p.cur = p.cur.left;
       if (path[1]) p.cur = p.cur.right;
       if (path[2]) p.cur = p.cur.left;
       return p.cur.v.from([1]);
     }`,
    ['es.array.from'],
  ],
  [
    'cut branch before direct branch',
    `const a = { x: { y: null, w: Map } }; const b = { z: null, m: null };
     b.m = a.x; a.x.y = b.z; b.z = b.m; const r = { p: null };
     r.p = b.m.y; r.p = b.z; export const out = r.p.w.groupBy(q, cb);`,
    ['es.map.group-by'],
  ],
  [
    'direct branch before cut branch',
    `const a = { x: { y: null, w: Map } }; const b = { z: null, m: null };
     b.m = a.x; a.x.y = b.z; b.z = b.m; const r = { p: null };
     r.p = b.z; r.p = b.m.y; export const out = r.p.w.groupBy(q, cb);`,
    ['es.map.group-by'],
  ],
  [
    'mutual writes keep Object.groupBy on d.y',
    `let a = { x: Array, y: { x: Promise, y: Iterator } }, b = { x: { x: {}, y: Promise }, y: Map }, d = { x: { x: Promise, y: {} }, y: Object };
     b.x = b.y; d.x.y = a.y.y; b.y = a.x.x; a.x.x = b.x.y; export const out = d.y.groupBy(q, f);`,
    ['es.object.group-by'],
  ],
  [
    'mutual writes keep Map.groupBy without Object.groupBy on b.x',
    `let a = { x: Array, y: { x: Promise, y: Iterator } }, b = { x: { x: {}, y: Promise }, y: Map }, d = { x: { x: Promise, y: {} }, y: Object };
     b.x = b.y; d.x.y = a.y.y; b.y = a.x.x; a.x.x = b.x.y; export const out = b.x.groupBy(q, f);`,
    ['es.map.group-by'],
    ['es.object.group-by'],
  ],
  [
    'private static field vs string key exchange',
    `export class C { static #x = { v: Object }; static ["#x"] = { v: Map };
      static run(f) { if (f) { C.#x = C["#x"]; C["#x"] = C.#x; } return C.#x.v.groupBy([1], String); } }`,
    ['es.object.group-by', 'es.map.group-by'],
  ],
  [
    'wildcard and exact writes on numeric destructure walkPath',
    `let a = []; const b = []; b[k] = [null, b]; b[1] = [Map];
     if (flag) a = b; const [[, [, [{ groupBy }]]]] = a; export const out = groupBy(xs, fn);`,
    ['es.map.group-by'],
  ],
]) {
  const outputs = await transformBoth(source, 'usage-global');
  for (const [emitter, code] of Object.entries(outputs)) {
    for (const mod of expected) check(`${ emitter }: ${ label } keeps ${ mod }`, code.includes(`core-js/modules/${ mod }`), true);
    for (const mod of forbidden) check(`${ emitter }: ${ label } omits ${ mod }`, code.includes(`core-js/modules/${ mod }`), false);
  }
}

// A deeper branch hitting the 64-step walk limit must not poison a shallower branch
// to the same written slot, while a path that only reaches past the limit stays cut.
{
  const chain60 = ['const a0 = { v: Map };', ...Array.from({ length: 60 }, (_, i) => `const a${ i + 1 } = { p: a${ i } };`)].join('\n');
  for (const [label, writes, expected] of [
    ['deep cut before shallow hit', 'u.k = r.b; u.k = r.a;', true],
    ['shallow hit before deep cut', 'u.k = r.a; u.k = r.b;', true],
    ['deep cut only', 'u.k = r.b;', false],
  ]) {
    const outputs = await transformBoth(`
      ${ chain60 }
      const r = { a: null, b: null };
      r.a = a60;
      r.b = r.a;
      const u = { k: null };
      ${ writes }
      export const out = u.k${ '.p'.repeat(60) }.v.groupBy(xs, fn);
    `, 'usage-global');
    for (const [emitter, code] of Object.entries(outputs)) {
      check(`${ emitter }: shared slot depth ceiling (${ label })`, code.includes('core-js/modules/es.map.group-by'), expected);
    }
  }
}

finish();
