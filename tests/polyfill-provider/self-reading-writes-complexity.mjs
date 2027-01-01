// A cursor reassigned in many guarded blocks to fresh nodes and to a slot read off itself (`node = node.prev`, a
// parser's or a tree walker's), its members read and written under guards testing it: a value read off the binding
// itself adds nothing to what a reader of the binding's values walks (`readsOffBindingItself`). count the binding
// lookups the detection makes over k blocks and over 2k - the census pre-pass and every member read, both parsers,
// both methods: a reader walking the binding again through each such write grows with a power of the blocks, and a
// union folding them into itself with their factorial. And a variable a destructuring initializes from calls reading
// it, one call per arm of a selection: the arms add nothing to one another, while a reader free to follow them in any
// order, or to go round through them for as long as its depth cap allows, never finishes
import { collectPrePassSites as collectBabelPrePassSites, createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { collectPrePassSites, createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { collectFileCensus } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { buildDestructureLeafMeta } from '../../packages/core-js-polyfill-provider/detect-usage/destructure.js';
import { planLoopHeadExtraction } from '../../packages/core-js-polyfill-provider/detect-usage/destructure-plan.js';
import { mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import { createUsageHandlerCore } from '../../packages/core-js-polyfill-provider/detect-usage/visitors.js';
import { adapters, createChecker, findNode, resolvePure } from './harness.mjs';

const { checkTruthy, finish } = createChecker('self-reading-writes-complexity');

// a member of the cursor pushed to, or a slot of it written: the census reads the written slot's receiver through
// the cursor's values (`overlay.ranges[last] = range` in `@lezer/common`)
const MEMBER_WRITES = {
  push: () => 'node.ranges.push(item)',
  'slot write': index => `node.ranges[${ index }] = item`,
};

function cursorSource(blocks, memberWrite) {
  const body = Array.from({ length: blocks }, (unused, index) => `    if (item.k${ index }) {
      if (node) node.depth++;
      node = new Node(node, ${ index });
    } else if (node && item.j${ index }) ${ memberWrite(index) };
    if (node && !--node.depth) node = node.prev;`);
  return `export function walk(list) {\n  let node = null;\n  for (const item of list) {\n${ body.join('\n') }\n  }\n}`;
}

// `count` arms of one selection, every one chosen by its own mode
function selection(count, arm) {
  return Array.from({ length: count }, (unused, index) => index < count - 1 ? `mode === ${ index } ? ${ arm(index) } : ` : arm(index)).join('');
}

// what the variable reaches a call through: the only argument, the same of a call awaited, a slot of its own in each
// callee, an argument beside another one, the closure of the callee, a loop element, a parameter default
// or a second call. Each value may lead back to the same binding
const INITIALIZERS = {
  'loop element': arms => `function read({ value }) { return value; }
for (var { value: rows } of [${ Array.from({ length: arms }, () => 'read(rows)').join(', ') }]) rows.at(0);`,
  'loop element wrapping the variable': arms => `function wrap(value) { return { value }; }
for (var { value: rows } of [${ Array.from({ length: arms }, () => 'wrap(rows)').join(', ') }]) rows.at(0);`,
  'loop element selecting the variable': arms => `function read({ value }) { return value; }
for (var { value: rows } of [${ selection(arms, () => 'read({ value: rows })') }]) rows.at(0);`,
  'parameter default': arms => `function read({ value } = rows) { return value; }
var { value: rows } = ${ selection(arms, () => 'read()') };
rows.at(0);`,
  'call in another function': arms => `function read({ value }) { return value; }
function step() { return read(rows); }
var { value: rows } = ${ selection(arms, () => 'step()') };
rows.at(0);`,
  'only argument': arms => `function read({ value }) { return value; }
var { value: rows } = ${ selection(arms, () => 'read(rows)') };
rows.at(0);`,
  'awaited call': arms => `function read({ value }) { return value; }
async function run() {
  var { value: rows } = ${ selection(arms, () => 'await read(rows)') };
  return rows.at(0);
}`,
  'positional slot': arms => `${ Array.from({ length: arms }, (unused, index) => `const read${ index } = ([${ ', '.repeat(index) }item]) => item;`).join('\n') }
for (const seed of seeds) {
  var { value: rows } = rows ? ${ Array.from({ length: arms }, (unused, index) => `read${ index }(rows)`).join(' || ') } : seed;
}
rows.at(0);`,
  'argument beside another': arms => `function wrap(value, label) { return { value, label }; }
for (const seed of seeds) {
  var { value: rows, label } = rows ? ${ selection(arms, index => `wrap(rows, ${ index })`) } : seed;
}
rows.at(0);`,
  'another variable': arms => `function wrap(value) { return { value }; }
var { value: { next: rows } } = tail;
var { value: tail } = ${ selection(arms, index => index ? 'wrap(rows)' : '{ value: rows }') };
rows.at(0);`,
  closure: arms => `function wrap(label) { return { value: rows, label }; }
for (const seed of seeds) {
  var { value: rows, label } = rows ? ${ selection(arms, index => `wrap(${ index })`) } : seed;
}
rows.at(0);`,
};

// the binding lookups and the claims detecting `source` makes, the lookups cut short past `budget` - an
// unbounded walk must fail this suite, not hang it (`lookups: null`). `bare` takes the positions off every node,
// the way a tree another plugin has rebuilt comes, and `halved` leaves the arguments of the calls their `start`
// alone, the way one copying a single offset to the node it makes does
function detect({ parser, method, source, budget = Infinity, bare = false, halved = false, match = null, inspect = null }) {
  const program = parser.parseAndScope(source);
  if (bare) findNode(program.node, node => {
    for (const key of ['start', 'end', 'loc', 'range']) delete node[key];
    return false;
  });
  if (halved) findNode(program.node, node => {
    if (node.type === 'CallExpression') for (const argument of node.arguments) for (const key of ['end', 'loc', 'range']) delete argument[key];
    return false;
  });
  let mutated = null;
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
    method,
    resolvePure,
    getMutatedStatics: () => mutated,
  });
  let lookups = 0;
  let claims = 0;
  const { getBinding } = adapter;
  adapter.getBinding = function (...args) {
    if (++lookups > budget) throw new RangeError('lookup budget exceeded');
    return getBinding.apply(this, args);
  };
  try {
    if (inspect) return { answer: inspect(program, adapter), lookups };
    if (method === 'usage-pure') {
      const census = collectFileCensus(program.node, [mutationShapesReducer()]);
      mutated = (parser.name === 'babel'
        ? collectBabelPrePassSites(program, adapter, census)
        : collectPrePassSites({ ast: program.node, adapter, census, collectMutations: true })).mutated;
    }
    const core = createUsageHandlerCore({
      adapter,
      method,
      resolvePure,
      onUsage(meta) {
        if (!match || match(meta)) claims++;
      },
    });
    for (const path of parser.collectPaths(program, 'MemberExpression')) core.emitMemberUsage(path);
    return { lookups, claims };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    return { lookups: null, claims };
  }
}

for (const parser of adapters) for (const method of ['usage-pure', 'usage-global']) {
  for (const [spelling, memberWrite] of Object.entries(MEMBER_WRITES)) {
    const label = `${ parser.name }/${ method }/${ spelling }`;
    const short = detect({ parser, method, source: cursorSource(6, memberWrite) });
    // twice the blocks: a detection quadratic in them makes about four times the lookups, one walking the cursor
    // again per such write eight times and more, one folding them into their own union thousands of times
    const long = detect({ parser, method, source: cursorSource(12, memberWrite), budget: short.lookups * 5 });
    checkTruthy(`${ label }/the member reads claim`, short.claims > 0, `${ short.claims } claims`);
    checkTruthy(`${ label }/doubled member reads claim`, long.claims > short.claims, `${ short.claims } -> ${ long.claims } claims`);
    checkTruthy(
      `${ label }/doubled lookups remain live`,
      long.lookups !== null && long.lookups > short.lookups,
      `${ short.lookups } -> ${ long.lookups ?? `past ${ short.lookups * 5 }` }`,
    );
    checkTruthy(
      `${ label }/lookups stay quadratic in the blocks`,
      long.lookups !== null,
      `${ short.lookups } -> ${ long.lookups ?? `past ${ short.lookups * 5 }` }`,
    );
  }
  for (const [spelling, source] of Object.entries(INITIALIZERS)) {
    const label = `${ parser.name }/${ method }/${ spelling }`;
    // Allow up to 10000 lookups for three arms and six times that count for six arms.
    // Following the arms in every order can multiply the work a hundredfold or more.
    const short = detect({ parser, method, source: source(3), budget: 1e4 });
    const long = detect({ parser, method, source: source(6), budget: (short.lookups ?? 0) * 6 });
    checkTruthy(`${ label }/the read of the variable claims`, short.claims > 0, `${ short.claims } claims`);
    checkTruthy(`${ label }/lookups of three arms are bounded`, short.lookups !== null, 'past 10000');
    checkTruthy(
      `${ label }/doubled arms make a bounded factor of lookups`,
      long.lookups !== null && long.claims > 0,
      `${ short.lookups } -> ${ long.lookups ?? `past ${ (short.lookups ?? 0) * 6 }` }, ${ long.claims } claims`,
    );
    // a read minted for a slot has no span to be known by there, and the walk still has to end. it makes up to an
    // order more lookups than one that can tell where a read stands
    const bare = detect({ parser, method, source: source(3), budget: 1e5, bare: true });
    checkTruthy(`${ label }/lookups without positions are bounded`, bare.lookups !== null && bare.claims > 0, `${ bare.claims } claims`);
    const halved = detect({ parser, method, source: source(3), budget: 1e5, halved: true });
    checkTruthy(`${ label }/lookups with half a span on the arguments are bounded`, halved.lookups !== null && halved.claims > 0, `${ halved.claims } claims`);
  }
}

// A write through a slot walks the receiver during the mutation census itself.
// With no positions, each arm can lead back to the same call on the next step.
for (const parser of adapters) for (const [reader, call] of [
  ['function read({ next } = row) { return next; }', 'read()'],
  ['function read({ next }) { return next; } function step() { return read(row); }', 'step()'],
]) {
  const source = `function walk(root, moves) {
  ${ reader }
  for (const mode of moves) {
    var { value: row } = row ? (${ selection(3, () => call) }) : root;
    row.info.from = mode;
    use(row.items.at(0));
  }
}`;
  const result = detect({
    parser,
    method: 'usage-pure',
    source,
    bare: true,
    budget: 50000,
    match: meta => meta.key === 'at',
  });
  checkTruthy(`${ parser.name }/census with ${ call } and no positions`, result.lookups !== null && result.claims > 0);
}

// The member visitor alone misses the work spent on the parameter and on planning
// the loop head. Supply the caller list even when the parser lost all positions.
// An empty list of candidates must not restart the search. A later caller can
// still supply Math, even in the same list if a write separates the calls.
for (const parser of adapters) for (const bare of [false, true]) {
  const label = `${ parser.name }/loop callers${ bare ? ' without positions' : '' }`;
  const calls = Array(12).fill('read(rows)').join(', ');
  const list = `function read({ fround }) { return fround; }
for (var { value: rows, extra } of [${ calls }]) rows.at(0);
read(Math);`;
  const body = `function read({ fround }) { return fround; }
let seed = {};
for (var { value: rows } of [read(rows), { value: seed }]) seed = Math, read(rows);`;
  const gap = `function read({ fround }) { return fround; }
let seed = {};
for (var { value: rows } of [read(rows), { value: seed }, (seed = Math, 0), read(rows)]) use(rows);`;
  for (const [name, source, found] of [
    ['list keeps Math', list, true],
    ['list without a static', list.replace('\nread(Math);', ''), false],
    ['later write keeps Math', body, true],
    ['intervening write keeps Math', gap, true],
  ]) {
    const result = detect({
      parser,
      method: 'usage-global',
      source,
      bare,
      budget: 35000,
      inspect(program, adapter) {
        const objectPattern = parser.pickPath(program, 'ObjectPattern');
        const sites = parser.collectPaths(program, 'CallExpression', path => path.node.callee.name === 'read');
        const unionSink = [];
        const meta = buildDestructureLeafMeta({
          descriptor: { host: 'parameter', objectPattern },
          key: 'fround',
          adapter,
          parameterCallSites: () => sites.map(callPath => ({ callPath, argIndex: 0, pairing: { args: callPath.node.arguments } })),
          unionSink,
        });
        return found ? meta?.object === 'Math' && unionSink.includes('Math')
          : meta?.object === null && !unionSink.length;
      },
    });
    checkTruthy(`${ label }/${ name }`, result.answer, `${ result.lookups ?? 'past 35000' } lookups`);
  }
  const plan = detect({
    parser,
    method: 'usage-pure',
    source: list,
    bare,
    budget: 1000,
    inspect(program, adapter) {
      return planLoopHeadExtraction(parser.pickPath(program, 'ForOfStatement'), { adapter, resolvePure: () => null });
    },
  });
  checkTruthy(`${ label }/flat head needs no relocation`, plan.answer === null && plan.lookups > 0, `${ plan.lookups ?? 'past 1000' } lookups`);
  // A nested sibling asks about the native read order even when the head stays in place.
  for (const count of [1, 2]) {
    const nested = detect({
      parser,
      method: 'usage-pure',
      source: `function read({ value }) { return value; }
for (var { a = effect(), value: rows, extra: { z } } of [${ Array(count).fill('read(rows)').join(', ') }]) rows.at(0);`,
      bare,
      budget: 40000,
      inspect(program, adapter) {
        return planLoopHeadExtraction(parser.pickPath(program, 'ForOfStatement'), { adapter, resolvePure: () => null });
      },
    });
    checkTruthy(`${ label }/${ count } nested head calls`, nested.answer === null && nested.lookups > 0, `${ nested.lookups ?? 'past 40000' } lookups`);
  }
}

// Each loop reads its first element both as a possible value and as its main source.
// The main source can still resolve Math at depth 64. One step further, only a generic
// property claim remains. Counting claims alone would accept either result at both depths.
for (const parser of adapters) for (const count of [64, 65]) {
  const loops = Array.from({ length: count }, (unused, index) => `for (const { v: a${ index + 1 } } of [{ v: a${ index } }]) {`);
  const source = `const a0 = Math;\n${ loops.join('\n') }\nuse(a${ count }.fround(1));\n${ '}'.repeat(count) }`;
  const result = detect({
    parser,
    method: 'usage-pure',
    source,
    budget: 1e5,
    match: meta => meta.key === 'fround' && (count === 64
      ? meta.placement === 'static' && meta.object === 'Math'
      : meta.placement === 'prototype' && meta.object === null),
  });
  checkTruthy(
    `${ parser.name }/usage-pure/${ count } nested loop heads`,
    result.lookups !== null && result.claims > 0,
    'past 100000 or missing the expected fround claim',
  );
}

// Different keys on the same variable build a different path on every descent.
// Even two calls used to exceed 150000 lookups. A repeated call can also occur
// in a selection or on either side of an unrelated element.
for (const parser of adapters) for (const method of ['usage-global', 'usage-pure']) {
  const readers = `function pickLeft({ left }) { return left; }
function pickRight({ right }) { return right; }`;
  const defaults = `function left({ left } = row) { return left; }
function right({ right } = row) { return right; }`;
  const wrappers = `${ readers }
function left() { return pickLeft(row); }
function right() { return pickRight(row); }`;
  const choice = 'mode === 0 ? left() : right()';
  const cursor = `const values = [];
for (const mode of moves) {
  var { value: row } = row ? (${ choice }) : root;
  values.push(row.items.at(0));
}
return values;`;
  const read = 'function read({ value }) { return value; }';
  const choices = selection(12, () => 'read(row)');
  const separated = Array(12).fill('read(row)').join(', seed, ');
  for (const [name, source, budget] of [
    ['two keys', `${ readers } for (var { value: row } of [pickLeft(row), pickRight(row)]) row.at(0);`, 12000],
    ['defaults', `${ defaults } var { value: row } = ${ choice }; row.at(0);`, 35000],
    ['wrappers', `${ wrappers } var { value: row } = ${ choice }; row.at(0);`, 23000],
    ['cursor with defaults', `function walk(root, moves) { ${ defaults }\n${ cursor } }`, 60000],
    ['cursor with wrappers', `function walk(root, moves) { ${ wrappers }\n${ cursor } }`, 100000],
    ['one selection', `${ read } for (var { value: row } of [${ choices }]) row.at(0);`, 3000],
    ['separated calls', `${ read } for (var { value: row } of [${ separated }]) row.at(0);`, 1000],
  ]) {
    const result = detect({ parser, method, source, budget, match: meta => meta.key === 'at' });
    checkTruthy(
      `${ parser.name }/${ method }/${ name } keeps the at claim within budget`,
      result.lookups !== null && result.claims > 0,
      `${ result.lookups ?? `past ${ budget }` } lookups, ${ result.claims } claims`,
    );
  }
  if (method === 'usage-global') {
    // A second visit through a different key can still lead to Math.
    const follow = `for (let i = 0; i < 3; i++) {
  const mode = i - 1;
  var { value: row } = i ? ${ choice } : { value: { left: { value: { right: { value: Math } } } } };
}`;
    for (const [name, source] of [
      ['default chain', `${ defaults } ${ follow }`],
      ['wrapper chain', `${ wrappers } ${ follow }`],
      ['late source', `${ read } for (var { value: row } of [${ separated }, { value: Math }]) {}`],
      ['late getter', `${ read } for (var { value: row } of [${ choices }, { get value() { return Math; } }]) {}`],
    ]) {
      const result = detect({
        parser,
        method,
        source: `${ source }\nuse(row.fround(1.25));`,
        budget: 1.5e5,
        match: meta => meta.placement === 'static' && meta.object === 'Math' && meta.key === 'fround',
      });
      checkTruthy(`${ parser.name }/keeps Math through ${ name }`, result.lookups !== null && result.claims > 0);
    }
  }
}

// A slot of the same variable can be read twice on the way to Math. Stopping at the
// first repetition loses the static method, even if a generic property claim survives.
for (const parser of adapters) for (const [name, functions, call] of [
  ['parameter default', 'function read({ v } = x) { return v; }', 'read()'],
  ['forwarding call', 'function read({ v }) { return v; } function step() { return read(x); }', 'step()'],
]) {
  const source = `const source = { slot: { v: { val: { v: { val: Math } } } } };
${ functions }
for (let i = 0; i < 3; i++) {
  var { val: x } = i ? ${ call } : { val: source.slot };
}
use(x.fround(1.25));`;
  const result = detect({
    parser,
    method: 'usage-global',
    source,
    budget: 1e4,
    match: meta => meta.placement === 'static' && meta.object === 'Math' && meta.key === 'fround',
  });
  checkTruthy(`${ parser.name }/usage-global/${ name } reads both slots`, result.lookups !== null && result.claims > 0);
}

// A direct argument can meet itself or a different active argument while a
// default and a closure read the same cursor. The second step still reaches Math.
for (const parser of adapters) for (const calls of [
  ['read()', 'pick(x)', 'step()'],
  ['step()', 'pick((x))', 'read()'],
  ['read()', 'pick(x!)', 'step()', 'pick(x)'],
]) for (const bare of [false, true]) {
  const source = `const source = { slot: { value: { value: { value: { value: Math } } } } };
function read({ value } = x) { return value; }
function pick({ value }) { return value; }
function step() { return pick(x); }
for (let i = 0; i < 3; i++) {
  const mode = i - 1;
  var { value: x } = i ? ${ selection(calls.length, index => calls[index]) } : { value: source.slot };
}
use(x.fround(1.25));`;
  const result = detect({
    parser,
    method: 'usage-global',
    source,
    bare,
    budget: calls.length === 3 ? 15000 : 40000,
    match: meta => meta.placement === 'static' && meta.object === 'Math' && meta.key === 'fround',
  });
  checkTruthy(`${ parser.name }/mixed ${ calls.join(', ') }/bare ${ bare }`, result.lookups !== null && result.claims > 0);
}

// A table beside the value a call yields, the value a search has narrowed turn by turn. Whether a read stands inside
// the literal the call yields is told by spans, and in a tree without them is asked of the literal itself: once for
// each read of a walk. Asked on every question, it reads the table again for each turn, twice as often and more
function tableSource(steps, entries) {
  const turns = Array.from({ length: steps }, (unused, index) => `  const a${ index + 1 } = path[${ index }] ? a${ index }?.left : a${ index }?.right;`);
  return `export function search(path, id) {
  const config = ${ '{ right: '.repeat(steps) }{ math: Math }${ ' }'.repeat(steps) };
  const initial = config, tree = initial, a0 = tree;
${ turns.join('\n') }
  function snapshot(id) { return { node: a${ steps }, id, ${ Array.from({ length: entries }, (unused, index) => `k${ index }: ${ index }`).join(', ') } }; }
  return snapshot(id).node?.math.fround(1.25);
}`;
}

function tableReads(parser, steps, entries, bare) {
  const program = parser.parseAndScope(tableSource(steps, entries));
  let reads = 0;
  let claims = 0;
  findNode(program.node, node => {
    if (bare) for (const key of ['start', 'end', 'loc', 'range']) delete node[key];
    if (typeof node.type === 'string' && /^k\d+$/.test(node.key?.name)) {
      const { type } = node;
      Object.defineProperty(node, 'type', {
        configurable: true,
        get() {
          reads++;
          return type;
        },
      });
    }
    return false;
  });
  const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-global', resolvePure });
  const core = createUsageHandlerCore({ adapter, method: 'usage-global', resolvePure, onUsage() { claims++; } });
  for (const path of parser.collectPaths(program, 'MemberExpression')) core.emitMemberUsage(path);
  return { reads, claims };
}

for (const parser of adapters) for (const [steps, entries] of [[4, 32], [8, 64]]) {
  const label = `${ parser.name }/table beside a yielded value/${ steps } turns`;
  const spans = tableReads(parser, steps, entries, false);
  const bare = tableReads(parser, steps, entries, true);
  checkTruthy(`${ label }/its entries are read`, spans.reads > entries && spans.claims > 0, `${ spans.reads } reads, ${ spans.claims } claims`);
  checkTruthy(
    `${ label }/a tree without positions reads them at most 1.5x as often`,
    bare.claims > 0 && bare.reads <= spans.reads * 1.5,
    `${ spans.reads } -> ${ bare.reads } reads`,
  );
}

finish();
