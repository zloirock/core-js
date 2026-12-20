// A file without a pure source must not expand every alias to rediscover that absence.
// Count input reads, not time: four times as many written aliases stays linear.
import { adapters, createChecker } from './harness.mjs';
import { collectFileCensus, resolveModuleFormat, walkAstChildren } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { escapedCtorReferencesReducer, mutationShapesReducer, selectedCtorEscapes } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';

const { check, checkTruthy, finish } = createChecker('census-import-work');

// Count field reads while the census follows local writes, with either reducer order.
function aliasReads(parser, prefix, size, reverse) {
  const aliases = Array.from({ length: size }, (_, index) => `const a${ index } = ${ index ? `a${ index - 1 }` : 'first' }; holder.value = a${ index };`).join('\n');
  const program = parser.parseAndScope(`${ prefix } const first = {}, holder = {};\n${ aliases }`).node;
  const work = [program];
  let reads = 0;
  while (work.length) {
    const node = work.pop();
    walkAstChildren(node, child => work.push(child));
    if (node.type !== 'Identifier') continue;
    const { name } = node;
    Object.defineProperty(node, 'name', { configurable: true, get() {
      reads++;
      return name;
    } });
  }
  const reducers = [mutationShapesReducer(null), escapedCtorReferencesReducer()];
  const { mutationRoots } = collectFileCensus(program, reverse ? reducers.reverse() : reducers);
  const label = `${ parser.name }/${ prefix }/${ reverse }/${ size }`;
  check(`${ label }: no builtin writes`, mutationRoots.names.size, 0);
  check(`${ label }: no unknown write target`, mutationRoots.open, false);
  checkTruthy(`${ label }: counter is live`, reads > size);
  return reads;
}

for (const parser of adapters) for (const prefix of ['', 'import unrelated from "elsewhere";', 'require("elsewhere");']) {
  for (const reverse of [false, true]) {
    const counts = [16, 64].map(size => aliasReads(parser, prefix, size, reverse));
    checkTruthy(`${ parser.name }/${ prefix }/${ reverse }: alias reads grow linearly`, counts[1] <= counts[0] * 5);
  }
}

// A real pure invoker keeps the constructor in the known callee. An unknown
// invoker hands it out. Keep import/require availability separate from binding proof.
for (const parser of adapters) for (const pkg of ['@core-js/pure', 'my-pure']) {
  const path = `${ pkg }/actual/reflect/apply`;
  for (const [prefix, call, suffix = '', escaped = false] of [
    [`import invoke from '${ path }';`, 'invoke'],
    [`import { default as invoke } from '${ path }';`, 'invoke'],
    [`import invoke = require('${ path }');`, 'invoke'],
    [`const invoke = require('${ path }'); const alias = invoke;`, 'alias'],
    [`function run() { const invoke = (0, require)('${ path }');`, 'invoke', '} run();'],
    [`function run() { const invoke = require?.(\`${ path }\`);`, 'invoke', '} run();'],
    [`var invoke = _interopRequireDefault(require('${ path }'));`, 'invoke.default'],
    ['', 'unknown', '', true],
    [`import invoke from '${ path }'; function run(invoke) {`, 'invoke', '} run(unknown);', true],
  ]) for (const reverse of [false, true]) {
    const source = `function read(value) { return value.groupBy; } ${ prefix } ${ call }(read, null, [Map]); ${ suffix }`;
    const program = parser.parseAndScope(source).node;
    const reducers = [mutationShapesReducer(null), escapedCtorReferencesReducer({ packages: [pkg] })];
    const { escapedCtorNames } = collectFileCensus(program, reverse ? reducers.reverse() : reducers);
    const label = `${ parser.name }/${ prefix }/${ reverse }`;
    check(`${ label }: global escape`, escapedCtorNames.has('Map'), escaped);
    check(`${ label }: pure escape`, escapedCtorNames.has('Map', true), escaped);
  }
}

// Census-local availability cannot survive into another package configuration or file.
for (const parser of adapters) {
  // The two namesakes occur at the same lexical depth but only one reaches an unknown caller.
  for (const [exposed, kept] of [['Map', 'Object'], ['Object', 'Map']]) {
    const source = `function send() { const C = ${ exposed }; unknown(C); }
      function read() { const C = ${ kept }; return C.groupBy; } send(); read();`;
    const program = parser.parseAndScope(source).node;
    const { escapedCtorNames } = collectFileCensus(program, [mutationShapesReducer(null), escapedCtorReferencesReducer()]);
    check(`${ parser.name }/namesakes/${ exposed } escapes`, escapedCtorNames.has(exposed, true), true);
    check(`${ parser.name }/namesakes/${ kept } static read`, escapedCtorNames.has(kept, true), false);
  }
  const source = 'import invoke from "my-pure/actual/reflect/apply";'
    + ' function read(value) { return value.groupBy; } invoke(read, null, [Map]);';
  const program = parser.parseAndScope(source).node;
  for (const enabled of [false, true, false]) {
    const reducers = [mutationShapesReducer(null), escapedCtorReferencesReducer({ packages: enabled ? ['my-pure'] : [] })];
    const { escapedCtorNames } = collectFileCensus(program, reducers);
    check(`${ parser.name }: reused AST, package enabled ${ enabled }`, escapedCtorNames.has('Map'), !enabled);
  }
  const empty = parser.parseAndScope('').node;
  const { escapedCtorNames } = collectFileCensus(empty, [mutationShapesReducer(null), escapedCtorReferencesReducer()]);
  check(`${ parser.name }: next empty file`, escapedCtorNames.has('Map'), false);
}

// A scoped recheck only pays off when the selected constructor owes a namespace to a retained read.
for (const parser of adapters) for (const [source, expected] of [
  ["const S = typeof Symbol === 'function' ? Symbol : {}; export const it = S.iterator;", 1],
  ["const S = (((typeof Symbol) === 'function') ? (Symbol) : {}); export const it = S.iterator;", 1],
  ["const S = typeof Symbol === 'function' ? Symbol : {}; export const value = 1;", 0],
  ["const root = typeof window === 'undefined' ? globalThis : window; export const x = root.location;", 0],
  ['const C = flag ? Map : Object; export const method = C.groupBy;', 0],
]) {
  const program = parser.parseAndScope(source).node;
  const { heldCtorSelections } = collectFileCensus(program, [mutationShapesReducer(null, true), escapedCtorReferencesReducer({ preserveRealmReads: true })]);
  check(`${ parser.name }/selections needing scoped resolution: ${ source }`, heldCtorSelections?.size ?? 0, expected);
}

// Resolving a constructor used only for static calls must not walk unrelated expressions again.
for (const parser of adapters) for (const [extra, held, secondWalk = false] of [
  ['', false],
  ['export const exposed = Map;', true],
  ['const D = flag ? Map : Other; D.groupBy(rows, key);', true],
  ['consume(C);', true, true],
  ["('groupBy' in C)();", false, true],
]) {
  const path = parser.parseAndScope(`const unrelated = [0]; const C = typeof Map !== 'undefined' ? Map : Legacy;
    export const result = C.groupBy(rows, key); ${ extra }`);
  const census = collectFileCensus(path.node, [mutationShapesReducer(null, true), escapedCtorReferencesReducer({ preserveRealmReads: true })]);
  const sentinel = path.node.body[0].declarations[0].init;
  const { elements } = sentinel;
  let visits = 0;
  Object.defineProperty(sentinel, 'elements', { get() {
    visits++;
    return elements;
  } });
  const selected = selectedCtorEscapes(path, { decidedSelection: () => ({ substituted: true, fold: 'consequent' }) }, census, {});
  check(`${ parser.name }/selected constructor namespace/${ extra }`, selected.has('Map', true), held);
  if (!extra) {
    selected.hold('Promise');
    check(`${ parser.name }/selected answer holds the added constructor`, selected.has('Promise', true), true);
    check(`${ parser.name }/raw answer is independent`, census.escapedCtorNames.has('Promise', true), false);
    check(`${ parser.name }/raw selection still holds Map`, census.escapedCtorNames.has('Map', true), true);
  }
  check(`${ parser.name }/second walk for selected constructor/${ extra }`, visits > 0, secondWalk);
}

// The emitter may select the alternate branch or leave the presence test undecided.
for (const parser of adapters) {
  const path = parser.parseAndScope("const C = typeof Map === 'undefined' ? Legacy : Map; export const r = C.groupBy(rows, key);");
  const census = collectFileCensus(path.node, [mutationShapesReducer(null, true), escapedCtorReferencesReducer({ preserveRealmReads: true })]);
  for (const fold of [null, 'alternate']) {
    const adapter = { decidedSelection: () => fold && { substituted: true, fold } };
    check(`${ parser.name }/reversed selection/${ fold }`, selectedCtorEscapes(path, adapter, census, {}).has('Map', true), !fold);
  }
}

// A second script can read PublicMap.groupBy after the first script has published the constructor.
for (const parser of adapters) for (const id of ['legacy.js', 'wrapped.cjs']) {
  const program = parser.parseAndScope('var PublicMap = Map;', 'script').node;
  resolveModuleFormat({ id, program, declaredSourceType: 'script' });
  for (const isolated of [false, true]) {
    const { escapedCtorNames } = collectFileCensus(program, [escapedCtorReferencesReducer()], { isolated });
    check(`${ parser.name }/${ id }/${ isolated }: published constructor`, escapedCtorNames.has('Map', true), id === 'legacy.js');
  }
}

finish();
