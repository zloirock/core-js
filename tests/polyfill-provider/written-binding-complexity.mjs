// The reads of a binding written ever more often cost no more each. A read follows at most `MAX_FOLLOWED_WRITES` writes
// of one binding: past it the binding is not followed at all. The census follows every write, and what a binding's
// values hold it answers once per binding or per value set, not once per read. Each shape below writes one binding k
// times and reads it k times; every analysis a read asks walked all k writes once per read, so the work grew with k
// squared. Counted, not timed: reads of the `type` and the `start` of every node a write statement holds - the write,
// its target and its value - and every `Map#get` and `Array#push`, since a walk of what the census recorded per name
// reads no node, through the whole babel transform and through the detection the other leg runs, both methods. Twice
// the writes and reads must cost at most twice the count: it is linear in k on top of what the file costs anyway, so
// even a cheap walk of the writes per read shows as an excess
import { parse } from '@babel/parser';
import { transformFromAstSync } from '@babel/core';
import plugin from '../../packages/core-js-babel-plugin/index.js';
import { createEstreeAdapter, collectPrePassSites } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { collectFileCensus, walkAstNodes } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import { createUsageHandlerCore } from '../../packages/core-js-polyfill-provider/detect-usage/visitors.js';
import { adapters, createChecker, resolvePure } from './harness.mjs';

const { checkTruthy, finish } = createChecker('written-binding-complexity');

const SHAPES = {
  'reused slots passed to an exported writer': k => [
    'export function put(cell, key, text) { cell[key] = text; }',
    'export function fill(rows, data) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; put(cell, "title", data[${ i }]);`),
    'return data.at(-1); }',
  ],
  'slots under reassigned rows passed to an exported writer': k => [
    'export function put(cell, key, text) { cell[key] = text; }',
    'export function fill(rows, data, c) { let row;',
    ...Array.from({ length: k }, (unused, i) => `row = rows[${ i }]; put(row[c], "title", data[${ i }]);`),
    'return data.at(-1); }',
  ],
  'reused named slots passed to an exported writer': k => [
    'export function put(cell, key, text) { cell[key] = text; }',
    'export function fill(rows, data) { let row, cell;',
    ...Array.from({ length: k }, (unused, i) => `row = rows[${ i }]; cell = row.Array; put(cell, "title", data[${ i }]);`),
    'return data.at(-1); }',
  ],
  'calls through a reassigned writer': k => [
    'export function run(target, select) { let put;',
    ...Array.from({ length: k }, (unused, i) => `put = select ? left : right; put(target, ${ i });`),
    'return target.at(-1); }',
  ],
  'writes below a selected constructor': k => [
    'let w;',
    ...Array.from({ length: k }, (unused, i) => `w = c ? Map : Set; w[k${ i }].from = ${ i };`),
    'list.at(-1);',
  ],
  // Each use selects a value before reading the same binding's writes.
  ...Object.fromEntries(['cell || {}', 'ok ? cell : other', '(0, cell)', 'ok && cell'].map(argument => [
    `exported writer receiving ${ argument }`,
    k => [
      'export function put(cell, key, text) { cell[key] = text; }',
      'export function fill(rows, data) { let cell;',
      ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; put(${ argument }, "title", data[${ i }]);`),
      'return data.at(-1); }',
    ],
  ])),
  ...Object.fromEntries(['put || fallback', 'select ? put : fallback'].map(callee => [
    `calls through ${ callee }`,
    k => [
      'export function run(target, select) { let put;',
      ...Array.from({ length: k }, (unused, i) => `put = select ? left : right; (${ callee })(target, ${ i });`),
      'return target.at(-1); }',
    ],
  ])),
  'awaited argument passed to an exported writer': k => [
    'export function put(cell, key, text) { cell[key] = text; }',
    'export async function fill(rows, data) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; put(await cell, "title", data[${ i }]);`),
    'return data.at(-1); }',
  ],
  'awaited fallback passed to an exported writer': k => [
    'export function put(cell, key, text) { cell[key] = text; }',
    'export async function fill(rows, data) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; put(await (cell || {}), "title", data[${ i }]);`),
    'return data.at(-1); }',
  ],
  'calls through an awaited writer with a fallback': k => [
    'export async function run(target, select) { let put;',
    ...Array.from({ length: k }, (unused, i) => `put = select ? left : right; ((await put) || fallback)(target, ${ i });`),
    'return target.at(-1); }',
  ],
  'awaited receiver in a deletion': k => [
    'export async function clear(rows) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; Reflect.deleteProperty(await cell, 'Array');`),
    'return rows.at(-1); }',
  ],
  'Object.assign to an awaited target': k => [
    'export async function fill(rows, data) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; Object.assign(await cell, data[${ i }]);`),
    'return data.at(-1); }',
  ],
  'call through a reassigned writer with a fallback': k => [
    'export function fill(obj, data) { let put;',
    ...Array.from({ length: k }, (unused, i) => `put = ok ? left : right; (put || fb).call(null, obj, data[${ i }]);`),
    'return data.at(-1); }',
  ],
  'Reflect.apply through a reassigned writer with a fallback': k => [
    'export function fill(obj, data) { let put;',
    ...Array.from({ length: k }, (unused, i) => `put = ok ? left : right; Reflect.apply(put || fb, null, [obj, data[${ i }]]);`),
    'return data.at(-1); }',
  ],
  'fresh awaited aliases passed to Reflect.deleteProperty': k => [
    'export async function fill(rows, data) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; const t${ i } = await cell; Reflect.deleteProperty(t${ i }, "Array");`),
    'return data.at(-1); }',
  ],
  'fresh awaited aliases passed to Reflect.set': k => [
    'export async function fill(rows, data) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; const t${ i } = await cell; Reflect.set(t${ i }, "Array");`),
    'return data.at(-1); }',
  ],
  'fresh aliases of a reassigned writer': k => [
    'export async function fill(rows, data) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = ok ? left : right; const t${ i } = cell; (t${ i } || fb)(obj, data[${ i }]);`),
    'return data.at(-1); }',
  ],
  'a fresh alias with two writes after await': k => [
    'export async function fill(rows, data) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; const q${ i } = await cell; `
      + `let t${ i } = null; t${ i } = q${ i }; Reflect.deleteProperty(t${ i }, "Array");`),
    'return data.at(-1); }',
  ],
  'fresh aliases of a self-referencing binding': k => [
    'export function put(t, v) { t.title = v; }',
    'export async function fill(rows, data) { let cell = rows[0];',
    ...Array.from({ length: k }, (unused, i) => `cell = ok ? cell : rows[${ i }]; const t${ i } = await cell; put(t${ i }, 0);`),
    'return data.at(-1); }',
  ],
  'each awaited alias used in turn': k => [
    'export function put(t, v) { t.title = v; }',
    'export async function fill(rows, data) { const t0 = rows[0];',
    ...Array.from({ length: k }, (unused, i) => `const t${ i + 1 } = await t${ i }; put(t${ i + 1 }, 0);`),
    'return data.at(-1); }',
  ],
  'calls to a writer taken from a reassigned source': k => [
    'export function fill(rows, data, dst) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; `
      + `const { assign: t${ i } } = cell; (t${ i } || copy)(dst, data[${ i }]);`),
    'return data.at(-1); }',
  ],
  'calls to a writer taken from an array slot': k => [
    'export function fill(rows, data, dst) { let cell;',
    ...Array.from({ length: k }, (unused, i) => `cell = rows[${ i }]; `
      + `const [t${ i }] = cell; (t${ i } || copy)(dst, data[${ i }]);`),
    'return data.at(-1); }',
  ],
  'plain writes between the reads': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w = [${ i }];\nw.at(${ i });`),
  ],
  'every read, then every write': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w.at(${ i });`),
    ...Array.from({ length: k }, (unused, i) => `w = [${ i }];`),
  ],
  'guarded pattern writes of a static alias': k => [
    'let M;',
    ...Array.from({ length: k }, (unused, i) => `c && ({ Map: M } = globalThis);\nM.groupBy([${ i }], pick);`),
  ],
  // ... a presence test by a key no fold names asks the census for every constructor the binding may hold
  'presence tests by a key no fold names': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w = [${ i }];\nexport const p${ i } = k${ i } in w && w.at(${ i });`),
  ],
  'property descriptors of a written binding': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w = [${ i }];\nexport const p${ i } = Object.getOwnPropertyDescriptor(w, k${ i }) && w.at(${ i });`),
  ],
  'property probes of a written container slot': k => [
    'const box = { C: Map };',
    ...Array.from({ length: k }, (unused, i) => `box.C = c ? Map : Set;\nexport const p${ i } = Object.hasOwn(box.C, k${ i });`),
  ],
  'property probes of an imported container slot': k => [
    'import box from "./box.js";',
    ...Array.from({ length: k }, (unused, i) => `box.C = c ? Map : Set;\nexport const p${ i } = Object.hasOwn(box.C, k${ i });`),
  ],
  'property probes of a slot after a receiver effect': k => [
    'const box = { C: Map };',
    ...Array.from({ length: k }, (unused, i) => `box.C = c ? Map : Set;\nexport const p${ i } = Object.hasOwn((effect(), box).C, k${ i });`),
  ],
  'property probes through an unknown slot of a selected container': k => [
    'const box = { C: Map };',
    ...Array.from({ length: k }, (unused, i) => `box.C = c ? Map : Set;\nexport const p${ i } = Object.hasOwn((c${ i } ? box : other)[key].C, k${ i });`),
  ],
  'property probes of a parameter container slot': k => [
    'export function f(box, c) {',
    ...Array.from({ length: k }, (unused, i) => `box.C = c ? Map : Set;\nsink(Object.hasOwn(box.C, k${ i }));`),
    '}',
  ],
  'property probes of a slot after choosing its container': k => [
    'const box = { C: Map };',
    ...Array.from({ length: k }, (unused, i) => `box.C = c${ i } ? Map : Set;\nexport const p${ i } = Object.hasOwn((c${ i } ? box : other).C, k${ i });`),
  ],
  'property probes of the class being initialized': k => [
    'export class Holder { static C = Map; static {',
    ...Array.from({ length: k }, (unused, i) => `Holder.C = c ? Map : Set;\nuse(Object.hasOwn((effect(), Holder).C, k${ i }));`),
    '} }',
  ],
  'property probes of a local container inside a static block': k => [
    'export class Holder { static { let box = { C: Map };',
    ...Array.from({ length: k }, (unused, i) => `box = { C: c ? Map : Set };\nuse(Object.hasOwn(box.C, k${ i }));`),
    '} }',
  ],
  'property probes of a conditional receiver': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w = [${ i }];\nexport const p${ i } = Object.getOwnPropertyDescriptor(c ? w : other, k${ i });`),
  ],
  'exported key reads before module loads': k => [
    'const owners = { NaN: Map };',
    ...Array.from({ length: k }, (unused, i) => `export function f${ i }() { return owners[k${ i } + 2].groupBy; }`),
    ...Array.from({ length: k }, (unused, i) => `let k${ i };`),
    ...Array.from({ length: k }, (unused, i) => `const d${ i } = require("./d${ i }.cjs");`),
  ],
  // ... and a static read through a proxy hop asks whether the binding may hold the realm, of every value its writes
  // select, and whether the read may run ahead of one of them
  'static reads through a proxy hop of a realm alias': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `({ self: w } = globalThis);\nw.Array.from([${ i }]);`),
  ],
  'static reads off a name its writes select constructors into': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w.Array.from([${ i }]);`),
    ...Array.from({ length: k }, () => 'w = c ? Map : Set;'),
  ],
  'static reads off a redeclared name': k => [
    'var w = [0];',
    ...Array.from({ length: k }, (unused, i) => `var w = [${ i }];\nw.Array.from([${ i }], w.at(${ i }));`),
  ],
  'static reads off a name written with literals': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w = [${ i }];\nw.Array.from([${ i }], w.at(${ i }));`),
  ],
  // ... and a construction asks which function of the file the name stands on
  'constructions through a written name': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w = [${ i }];\nnew w(${ i }).at(0);`),
  ],
  'calls through fresh aliases of a written name': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w = [${ i }];\nconst f${ i } = w;\nf${ i }(${ i }).at(0);`),
  ],
  // ... and a member write lands on every container the name may hold, which the census files once past a ceiling
  'member writes through a name written with fresh containers': k => [
    'var w;',
    ...Array.from({ length: k }, (unused, i) => `w = {};\nw.a${ i } = [${ i }];\nw.a${ i }.at(0);`),
  ],
  // ... and the mutation census asks what each member write's receiver may hold, of every value its writes install
  'member writes through a nested container of a written name': k => [
    'var w;',
    ...Array.from({ length: k }, (unused, i) => `w = { n: {} };\nw.n.a${ i } = [${ i }];\nw.n.a${ i }.at(0);`),
  ],
  'member writes through a name a pattern writes': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `({ a: w } = { a: [${ i }] });\nw.x${ i } = ${ i };\nw.at(${ i });`),
  ],
  // ... and every read of a constructor asks after each patch through an alias of it
  'member writes through a written static alias': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w = c ? Map : Set;\nw.x${ i } = ${ i };\nw.groupBy([${ i }], g);`),
  ],
  // ... each from a scope of its own, which the census answers alike
  'member writes through a written static alias from blocks of their own': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `{\nw = c ? Map : Set;\nw.x${ i } = ${ i };\nw.groupBy([${ i }], g);\n}`),
  ],
  // ... and a read through a name only patterns write asks for the member paths it aliases
  'static reads through a realm alias only patterns write': k => [
    'let w;',
    ...Array.from({ length: k }, (unused, i) => `({ self: w } = globalThis);\nw.Array.from([${ i }]);`),
  ],
  // ... and through names bound to the statics, each written value a name the census follows in turn
  'member writes through a written alias of static aliases': k => [
    'const M = Map, S = Set;',
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w = c ? M : S;\nw.x${ i } = ${ i };\nw.groupBy([${ i }], g);`),
  ],
  // ... and each written value a chain of static keys off a global, dotted or computed, spelled alike at every write
  'member writes through an alias written with member chains': k => [
    'let w = [0];',
    ...Array.from({ length: k }, (unused, i) => `w = c ? globalThis.Map : self['Set'];\nw.x${ i } = ${ i };\nw.groupBy([${ i }], g);`),
  ],
};
const SIZES = [128, 256, 512];

// every `Map#get` and `Array#push` `measure` makes counts too: it runs synchronously, so no other suite of the
// runner runs inside it
const COUNTED_OPERATIONS = [[Map.prototype, 'get'], [Array.prototype, 'push']];
function measure(counter, run) {
  counter.nodeReads = 0;
  counter.opReads = 0;
  const originals = COUNTED_OPERATIONS.map(([prototype, key]) => prototype[key]);
  COUNTED_OPERATIONS.forEach(([prototype, key], at) => {
    prototype[key] = function (...args) {
      counter.opReads++;
      return originals[at].apply(this, args);
    };
  });
  try {
    return run();
  } finally {
    COUNTED_OPERATIONS.forEach(([prototype, key], at) => {
      prototype[key] = originals[at];
    });
  }
}

// every node an assignment or declaration holds - top-level or nested inside a block, function or static
// block - counts the reads of its `type` and `start`
function countWriteReads(program) {
  const counter = { nodeReads: 0, opReads: 0 };
  const writes = [];
  walkAstNodes({
    root: program,
    visit(node) {
      // Exported `const p0 = ...` declarations in `SHAPES` are the read probes, not writes.
      if (node.type === 'ExportNamedDeclaration' && node.declaration?.type === 'VariableDeclaration') return false;
      if (node.type === 'AssignmentExpression' || node.type === 'VariableDeclaration') {
        writes.push(node);
        return false;
      }
    },
  });
  const seen = new WeakSet();
  for (const write of writes) {
    walkAstNodes({
      root: write,
      visit(node) {
        if (seen.has(node)) return false;
        seen.add(node);
        for (const key of ['type', 'start']) {
          const value = node[key];
          Object.defineProperty(node, key, {
            configurable: true,
            get() {
              counter.nodeReads++;
              return value;
            },
          });
        }
      },
    });
  }
  return counter;
}

function babelReads(code, method) {
  const ast = parse(code, { sourceType: 'module' });
  const counter = countWriteReads(ast.program);
  // eslint-disable-next-line node/no-sync -- the counted window must not yield, or another suite runs inside it
  const { code: out } = measure(counter, () => transformFromAstSync(ast, code, {
    plugins: [[plugin, { method, version: '4.0', targets: { ie: 11 } }]],
    cloneInputAst: false,
    configFile: false,
    babelrc: false,
    filename: 'input.mjs',
  }));
  return { reads: counter.nodeReads + counter.opReads, nodeReads: counter.nodeReads, injected: /import /.test(out) };
}

function estreeReads(code, method) {
  const parser = adapters.find(each => each.name !== 'babel');
  const program = parser.parseAndScope(code);
  const paths = parser.collectPaths(program, 'MemberExpression');
  const counter = countWriteReads(program.node);
  let claims = 0;
  measure(counter, () => {
    let mutated = null;
    const adapter = createEstreeAdapter({ method, resolvePure, getMutatedStatics: () => mutated });
    if (method === 'usage-pure') {
      const census = collectFileCensus(program.node, [mutationShapesReducer()]);
      ({ mutated } = collectPrePassSites({ ast: program.node, adapter, census, collectMutations: true }));
    }
    const core = createUsageHandlerCore({ adapter, method, resolvePure, onUsage() { claims++; } });
    for (const path of paths) core.emitMemberUsage(path);
  });
  return { reads: counter.nodeReads + counter.opReads, nodeReads: counter.nodeReads, injected: claims > 0 };
}

for (const [shape, lines] of Object.entries(SHAPES)) for (const method of ['usage-pure', 'usage-global']) {
  for (const [leg, reads] of [['babel transform', babelReads], ['estree detection', estreeReads]]) {
    const counts = [];
    for (const k of SIZES) {
      const { reads: count, nodeReads, injected } = reads(lines(k).join('\n'), method);
      checkTruthy(`${ leg }/${ method }/${ shape }/${ k }: the reads claim`, injected);
      // a count of nothing would pass any ratio: the write nodes have to be read inside the measured window
      checkTruthy(`${ leg }/${ method }/${ shape }/${ k }: the writes are read`, nodeReads > 0, `${ nodeReads } write node reads`);
      counts.push(count);
    }
    for (let i = 1; i < SIZES.length; i++) {
      const ratio = counts[i] / counts[i - 1];
      checkTruthy(`${ leg }/${ method }/${ shape }: ${ SIZES[i - 1] } -> ${ SIZES[i] } writes and reads grow the reads `
        + `${ ratio.toFixed(4) }x, at most 2x`, ratio <= 2, counts.join(' -> '));
    }
  }
}

finish();
