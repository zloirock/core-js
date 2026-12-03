import { deepEqual, rejects, strictEqual, throws } from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, isAbsolute, join, parse, relative } from 'node:path';
import { mock } from 'node:test';
import { fileURLToPath } from 'node:url';
import util, { promisify, stripVTControlCharacters } from 'node:util';
import { runInNewContext } from 'node:vm';
import definitions from '@core-js/compat/built-in-definitions' with { type: 'json' };
import { parse as parseJS } from 'acorn';
import { assertES5 } from '../../scripts/assert-es5.mjs';
import { closeRollupBundle, makeStrictWarn } from '../transpiler-integration/warning-policy.mjs';
import { allCells, RUN_TIMEOUT_MS } from './cells.mjs';
import { CHILD_STOP_TIMEOUT_MS } from './deadline.mjs';
import { checkFailureLine, checkResultProblem, errorReason, renderValue } from './diagnostics.mjs';
import { checker, deepEqual as exerciseEqual } from './exercises/checks.mjs';
import { describeInput } from './input.mjs';
import { assertExerciseRegistry, librariesMatching } from './libraries.mjs';
import { prepare, reconcileRows, runtimeVerdict } from './manifest.mjs';
import { announceCell, reportBrowserCell } from './output.mjs';
import { cellScript } from './page.mjs';
import { HERE, NODE_MODULES, ROOT, isCoreJsModule, isExerciseChecker, resolveExercisePath } from './paths.mjs';
import { isSnapshotName } from './snapshots.mjs';
import { tsSources } from './ts-sources.mjs';
import { assertRawCheckFloor } from './raw-exercise.mjs';
import { assertCleanSandbox } from './stripped-realm.mjs';
import { assertWorkspacePayload } from './payload.mjs';
import { selectRunnableCells } from '../karma/e2e-libs-results.mjs';

const sparse = [];
sparse.length = 2;
strictEqual(exerciseEqual(sparse, ['a', 'b']), false);
strictEqual(exerciseEqual(['a', 'b'], sparse), false);
strictEqual(exerciseEqual(sparse, sparse.slice()), true);
strictEqual(exerciseEqual(sparse, [undefined, undefined]), false);

const enumerableX = { x: 1 };
const hiddenX = Object.defineProperty({ y: 2 }, 'x', { value: 1 });
strictEqual(exerciseEqual(enumerableX, hiddenX), false);
strictEqual(exerciseEqual(hiddenX, enumerableX), false);
strictEqual(exerciseEqual({ x: 1, y: 2 }, { y: 2, x: 1 }), true);
strictEqual(exerciseEqual(new Set([1]), new Set([2])), false);
strictEqual(exerciseEqual(new Set([1, 2]), new Set([2, 1])), false);
strictEqual(exerciseEqual(new Set([{ x: 1 }]), new Set([{ x: 1 }])), true);
strictEqual(exerciseEqual(new Map([['x', 1]]), new Map([['x', 2]])), false);
strictEqual(exerciseEqual(new Map([[{ x: 1 }, 2]]), new Map([[{ x: 1 }, 2]])), true);
const detached = checker();
for (const [name, first, second] of [
  ['set', new Set([1]), new Set([2])],
  ['map', new Map([['x', 1]]), new Map([['x', 2]])],
]) {
  const actual = Object.setPrototypeOf(first, null);
  const expected = Object.setPrototypeOf(second, Object.prototype);
  detached.check(name, actual, expected);
}
deepEqual(detached.checks.map(check => check.pass), [false, false]);
strictEqual(exerciseEqual(new Map(), new Set()), false);
strictEqual(exerciseEqual(new Set(), {}), false);
const recordPrototypes = [Map.prototype, Set.prototype];
const sizes = recordPrototypes.map(prototype => Object.getOwnPropertyDescriptor(prototype, 'size'));
let sizeReads = 0;
try {
  for (const prototype of recordPrototypes) {
    Object.defineProperty(prototype, 'size', {
      get() {
        sizeReads++;
        return 0;
      },
    });
  }
  strictEqual(exerciseEqual([{ id: 1, value: 7 }], [{ id: 1, value: 7 }]), true);
  strictEqual(exerciseEqual([{ id: 1, value: 7 }], [{ id: 1, value: 8 }]), false);
  strictEqual(sizeReads, 0);
} finally {
  for (const [index, prototype] of recordPrototypes.entries()) Object.defineProperty(prototype, 'size', sizes[index]);
}
const foreignBags = runInNewContext(`
  class Bag {
    constructor(value) { this.value = value; }
    get size() { throw new Error('ordinary class size was read'); }
    has() {}
    clear() {}
    add() {}
  }
  [new Bag(1), new Bag(1), new Bag(2)];
`);
strictEqual(exerciseEqual(foreignBags[0], foreignBags[1]), true);
strictEqual(exerciseEqual(foreignBags[0], foreignBags[2]), false);
const foreign = runInNewContext('({ set: new Set([1]), map: new Map([["x", 1]]) })');
strictEqual(exerciseEqual(foreign.set, new Set([1])), true);
strictEqual(exerciseEqual(new Set([2]), foreign.set), false);
strictEqual(exerciseEqual(foreign.map, new Map([['x', 1]])), true);
strictEqual(exerciseEqual(foreign.map, {}), false);
strictEqual(exerciseEqual(new Set(), Object.create(Set.prototype)), false);
for (const [prototype, first, second, remote] of [
  [Set.prototype, new Set([1]), new Set([2]), foreign.set],
  [Map.prototype, new Map([['x', 1]]), new Map([['x', 2]]), foreign.map],
]) {
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'forEach');
  delete prototype.forEach;
  try {
    strictEqual(exerciseEqual(first, remote), true);
    strictEqual(exerciseEqual(second, remote), false);
    strictEqual(exerciseEqual(first, second), false);
  } finally {
    Object.defineProperty(prototype, 'forEach', descriptor);
  }
}
class Bag {
  #items = [7];
  get size() { return this.#items.length; }
  add() { return this; }
  forEach(fn) { fn(7, 7, this); }
  toString() { throw new Error('comparison formatted an ordinary object'); }
}
strictEqual(exerciseEqual(new Set([7]), new Bag()), false);
strictEqual(exerciseEqual(new Bag(), foreign.set), false);
Object.defineProperty(Bag.prototype, Symbol.toStringTag, { value: 'Set' });
strictEqual(exerciseEqual(new Set([7]), new Bag()), false);
const requirePure = createRequire(import.meta.url);
const PureMap = requirePure('@core-js/pure/full/map');
const PureSet = requirePure('@core-js/pure/full/set');
const contents = new WeakMap();
const pureSize = Object.getOwnPropertyDescriptor(PureSet.prototype, 'size').get;
class SetView {
  constructor() { contents.set(this, new PureSet([7])); }
  get size() { return pureSize.call(contents.get(this)); }
  add(value) { contents.get(this).add(value); }
  forEach(visit) { contents.get(this).forEach(visit); }
}
Object.defineProperty(SetView.prototype, Symbol.toStringTag, { value: 'Set' });
strictEqual(exerciseEqual(new SetView(), new Set([7])), false);
strictEqual(exerciseEqual(new PureMap([['x', 1]]), foreign.map), true);
strictEqual(exerciseEqual(new PureSet([2]), foreign.set), false);
strictEqual(exerciseEqual(new PureSet([7]), new Bag()), false);
Object.defineProperty(Bag.prototype, 'size', { get() { return 1; } });
strictEqual(exerciseEqual(new Bag(), new Set([7])), false);
function ignoreElements() { /* The comparator must read elements through the prototype. */ }
const firstSet = Object.assign(new Set([1]), { forEach: ignoreElements, note: 'same' });
const secondSet = Object.assign(new Set([2]), { forEach: ignoreElements, note: 'same' });
strictEqual(exerciseEqual(firstSet, secondSet), false);
const sameSet = Object.assign(new Set([1]), { forEach: ignoreElements, note: 'different' });
strictEqual(exerciseEqual(firstSet, sameSet), false);
const field = Symbol('field');
for (const create of [() => ({}), () => [], () => new Map(), () => new Set([1])]) {
  const { checks, check } = checker();
  const actual = Object.assign(create(), { [field]: 1 });
  const expected = Object.assign(create(), { [field]: 1 });
  check('equal', actual, expected);
  expected[field] = 2;
  check('different value', actual, expected);
  strictEqual(checkFailureLine(checks[1]), 'different value actual=at [Symbol(field)] 1 expected=at [Symbol(field)] 2');
  delete expected[field];
  expected[Symbol('field')] = 1;
  check('different key', actual, expected);
  strictEqual(checkFailureLine(checks[2]), 'different key actual=at [Symbol(field)] 1 expected=at [Symbol(field)] <missing>');
  delete actual[field];
  check('extra key', actual, expected);
  strictEqual(checkFailureLine(checks[3]), 'extra key actual=at [Symbol(field)] <missing> expected=at [Symbol(field)] 1');
  deepEqual(checks.map(row => row.pass), [true, false, false, false]);
}
const readOnce = checker();
let lengthReads = 0;
const changingLength = new Proxy([0], {
  get(target, key) {
    if (key === 'length') return ++lengthReads;
    return target[key];
  },
});
readOnce.check('length read once', changingLength, [0, 0]);
strictEqual(lengthReads, 1);
strictEqual(checkFailureLine(readOnce.checks[0]), 'length read once actual=at [length] 1 expected=at [length] 2');

let equalLengthReads = 0;
const changingAfterComparison = new Proxy([1], {
  get(target, key) {
    if (key === 'length') return ++equalLengthReads === 1 ? 1 : 0;
    return target[key];
  },
});
strictEqual(exerciseEqual(changingAfterComparison, [1]), true);
strictEqual(equalLengthReads, 1);

const diagnostic = checker();
const wide = Array(128).fill('long common prefix');
diagnostic.check('length', wide, [...wide, 'tail']);
strictEqual(checkFailureLine(diagnostic.checks[0]), 'length actual=at [length] 128 expected=at [length] 129');
const disappearing = { x: 1 };
diagnostic.check('removed', disappearing, new Proxy({}, {
  ownKeys() {
    delete disappearing.x;
    return [];
  },
}));
strictEqual(diagnostic.checks[1].pass, false);
strictEqual(checkFailureLine(diagnostic.checks[1]), 'removed actual=at [x] "<removed during enumeration>" expected=at [x] <missing>');
const cycle = { value: 1 };
cycle.self = cycle;
const twinCycle = { value: 1 };
twinCycle.self = twinCycle;
strictEqual(exerciseEqual(cycle, twinCycle), true);
strictEqual(exerciseEqual(cycle, { value: 1, self: twinCycle }), false);
const sharedRoot = { value: 1, self: cycle };
strictEqual(exerciseEqual(cycle, sharedRoot), false);
strictEqual(exerciseEqual(sharedRoot, cycle), false);
const leftRoot = {};
const sharedBranch = { parent: leftRoot };
leftRoot.branch = sharedBranch;
const rightRoot = { branch: sharedBranch };
strictEqual(exerciseEqual(leftRoot, rightRoot), false);
strictEqual(exerciseEqual(rightRoot, leftRoot), false);
// Two references per level, one distinct node per level. Bound property reads instead of wall time.
let leafReads = 0;
let branch = {
  get value() {
    leafReads++;
    return 1;
  },
};
const leaf = branch;
for (let i = 0; i < 16; i++) branch = { first: branch, second: branch };
strictEqual(exerciseEqual({ branch }, { branch }), true);
strictEqual(leafReads, 2);
leaf.self = leaf;
leafReads = 0;
strictEqual(exerciseEqual({ branch }, { branch }), true);
strictEqual(leafReads <= 4, true);
function linkedGraph(wrap) {
  const root = {};
  let node = {
    parent: root,
    get value() {
      leafReads++;
      return 1;
    },
  };
  for (let i = 0; i < 16; i++) node = { first: wrap(node), second: wrap(node) };
  root.start = node;
  return root;
}
for (const wrap of [node => node, node => ({ next: node })]) {
  leafReads = 0;
  strictEqual(exerciseEqual(linkedGraph(wrap), linkedGraph(wrap)), true);
  strictEqual(leafReads, 2);
}

// Forward shortcuts and backward edges give these twenty vertices many simple paths.
function ladder() {
  const nodes = Array.from({ length: 20 }, () => ({
    get value() {
      leafReads++;
      return 1;
    },
  }));
  for (const [index, node] of nodes.entries()) {
    if (index + 1 < nodes.length) node.next = nodes[index + 1];
    if (index + 2 < nodes.length) node.shortcut = nodes[index + 2];
    if (index) node.previous = nodes[index - 1];
  }
  return nodes[0];
}
leafReads = 0;
strictEqual(exerciseEqual(ladder(), ladder()), true);
strictEqual(leafReads, 40);

// A pair equal under one pair of ancestors can disagree when reached via another edge.
function ring(length) {
  const nodes = Array.from({ length }, () => ({}));
  for (const [index, node] of nodes.entries()) node.next = nodes[(index + 1) % length];
  return nodes[0];
}
strictEqual(exerciseEqual(ring(60), ring(61)), false);
function sharedPrefix(split, depth) {
  const child = {};
  const root = { first: child, second: split ? {} : child };
  root.first.back = root.second.back = root;
  let node = root;
  for (let i = 0; i < depth; i++) node = { first: node, second: node };
  return node;
}
let lookups = 0;
const mapHas = Map.prototype.has;
// eslint-disable-next-line no-extend-native -- count graph operations independently of machine speed
Map.prototype.has = function (key) {
  if (++lookups > 10000) throw new Error('shared cyclic graph exceeded its lookup budget');
  return mapHas.call(this, key);
};
try {
  strictEqual(exerciseEqual(sharedPrefix(false, 16), sharedPrefix(true, 16)), true);
} finally {
  // eslint-disable-next-line no-extend-native -- restore the intrinsic before any other test runs
  Map.prototype.has = mapHas;
}
const firstRing = { next: {} };
firstRing.next.next = firstRing;
const secondRing = { next: {} };
secondRing.next.next = secondRing;
strictEqual(exerciseEqual({ a: firstRing, b: firstRing.next }, { a: secondRing, b: { next: secondRing } }), false);
twinCycle.value = 2;
strictEqual(exerciseEqual(cycle, twinCycle), false);
const mapCycle = new Map();
const twinMapCycle = new Map();
mapCycle.set('self', mapCycle);
twinMapCycle.set('self', twinMapCycle);
strictEqual(exerciseEqual(mapCycle, twinMapCycle), true);

let reads = 0;
const projected = {
  get toJSON() {
    const value = ++reads;
    function method() { return this === projected ? value : null; }
    method.call = () => 2;
    return method;
  },
};
strictEqual(exerciseEqual(projected, 1), true);
strictEqual(reads, 1);

let projections = 0;
class ProjectedNode {
  constructor(value) { this.value = value; }
  toJSON() {
    projections++;
    return typeof this.value === 'number' ? this.value : { left: this.value, right: this.value };
  }
}
function projectedGraph(value) {
  let node = new ProjectedNode(value);
  for (let i = 0; i < 14; i++) node = new ProjectedNode(node);
  return node;
}
strictEqual(exerciseEqual(projectedGraph(1), projectedGraph(1)), true);
strictEqual(projections, 30);
strictEqual(exerciseEqual(projectedGraph(1), projectedGraph(2)), false);

const differing = checker();
function accessor(n) {
  return { get value() { return n; } };
}
differing.check('projected', accessor(2), accessor(1));
strictEqual(checkFailureLine(differing.checks[0]), 'projected actual=at [value] 2 expected=at [value] 1');
function projection(n) {
  return { toJSON() { return n; } };
}
differing.check('toJSON', projection(3), projection(1));
strictEqual(checkFailureLine(differing.checks[1]), 'toJSON actual=3 expected=1');
function proxy(value, stored) {
  return new Proxy({ n: stored }, { get: (target, key) => key === 'n' ? value : target[key] });
}
differing.check('proxy', proxy(1, 90), proxy(2, 91));
strictEqual(checkFailureLine(differing.checks[2]), 'proxy actual=at [n] 1 expected=at [n] 2');
const issues = [{ code: 'invalid_type', message: 'Expected a number' }];
strictEqual(errorReason(new Error(JSON.stringify(issues, null, 2))).includes('Expected a number'), true);
const indices = Array.from({ length: 150 }, (_, i) => i);
const damaged = indices.with(149, -1);
const mismatch = checkFailureLine({ label: 'geometry', actual: [indices], expected: [damaged] });
strictEqual(mismatch, 'geometry actual=at [0][149] 149 expected=at [0][149] -1');
strictEqual(errorReason(new Error(`raw exercise failed - ${ mismatch }`)), `raw exercise failed - ${ mismatch }`);
strictEqual(renderValue(undefined) === renderValue('undefined'), false);
strictEqual(renderValue(sparse) === renderValue([undefined, undefined]), false);
function books(title) { return { author: { all: [{ title }] } }; }
const detail = checkFailureLine({ label: 'books', actual: books('BrokenA'), expected: books('Alpha') });
strictEqual(detail.includes('BrokenA') && detail.includes('Alpha'), true);
const longString = '\n'.repeat(4096);
strictEqual(renderValue(longString), `${ JSON.stringify(longString).slice(0, 2045) }...`);
for (const suffix of ['green', '']) {
  const failure = checkFailureLine({ label: 'svg', actual: `${ longString }red`, expected: longString + suffix });
  const tail = longString.slice(-24);
  strictEqual(failure, `svg actual=at offset 4096 ${ JSON.stringify(`${ tail }red`) } expected=at offset 4096 ${ JSON.stringify(tail + suffix) }`);
}
const shortString = `${ 'x'.repeat(2039) }A`;
const longTail = `${ 'x'.repeat(2039) }${ 'B'.repeat(4096) }`;
const shortWindow = `at offset 2039 "${ 'x'.repeat(24) }A"`;
const longWindow = `at offset 2039 "${ 'x'.repeat(24) }${ 'B'.repeat(24) }"`;
strictEqual(checkFailureLine({ label: 'asymmetric', actual: shortString, expected: longTail }), `asymmetric actual=${ shortWindow } expected=${ longWindow }`);
strictEqual(checkFailureLine({ label: 'asymmetric', actual: longTail, expected: shortString }), `asymmetric actual=${ longWindow } expected=${ shortWindow }`);
const earlyDifference = checkFailureLine({ label: 'svg', actual: `a${ longString }`, expected: `b${ longString }` });
strictEqual(earlyDifference.includes('actual=at offset 0 "a') && earlyDifference.includes('expected=at offset 0 "b'), true);
const inspectFailure = mock.method(util, 'inspect', () => { throw new Error('inspection unavailable'); });
syncBuiltinESMExports();
try {
  strictEqual(renderValue({ value: 1 }), '<unrenderable>');
} finally {
  inspectFailure.mock.restore();
  syncBuiltinESMExports();
}
throws(() => assertES5('() => 1', 'fixture'), /fixture: not ES5/u);
throws(() => librariesMatching('absent-library'), /no library matches filter/u);
assertExerciseRegistry(['one.mjs', 'checks.mjs', 'README.md'], ['one']);
throws(() => assertExerciseRegistry(['ready.mjs', 'unregistered.mjs'], ['ready', 'missing']), /missing: missing.mjs; unregistered: unregistered.mjs/u);
const resolveSource = tsSources().resolveId;
const resolvePublic = createRequire(import.meta.url).resolve;
for (const specifier of ['css-what/package.json', 'planck/dist/planck.mjs', 'planck/with-testbed']) {
  strictEqual(resolveSource(specifier), null);
  strictEqual(typeof resolvePublic(specifier), 'string');
}
strictEqual(resolveSource('entities/decode').endsWith(join('src', 'decode.ts')), true);
strictEqual(resolveSource('planck').endsWith(join('src', 'main.ts')), true);
const htmlparserEntry = join(NODE_MODULES, 'htmlparser2', 'src', 'index.ts');
strictEqual(resolveSource('./Parser.js', htmlparserEntry).endsWith(join('src', 'Parser.ts')), true);
strictEqual(resolveSource('../src/Parser.js', join(NODE_MODULES, 'htmlparser2', 'src-extra', 'index.ts')), null);
if (process.platform === 'win32') {
  strictEqual(resolveSource('./Parser.js', join(NODE_MODULES.toUpperCase(), 'HTMLPARSER2', 'SRC', 'index.ts')).endsWith(join('SRC', 'Parser.ts')), true);
}
const inputSummary = await describeInput();
const babelTsVersion = JSON.parse(await readFile(join(NODE_MODULES, '@babel', 'plugin-transform-typescript', 'package.json'))).version;
strictEqual(inputSummary.packages['@babel/plugin-transform-typescript'], babelTsVersion);
const babelTsPath = relative(NODE_MODULES, resolvePublic('@babel/plugin-transform-typescript'));
strictEqual(!babelTsPath.startsWith('..') && !isAbsolute(babelTsPath), true);
const colorjsExercise = join(HERE, 'exercises', 'colorjs.mjs');
strictEqual(await resolveExercisePath(colorjsExercise), colorjsExercise);
strictEqual(await resolveExercisePath(`${ HERE }/./exercises/colorjs.mjs`), colorjsExercise);
strictEqual(await resolveExercisePath('tests/e2e-libs/exercises/colorjs.mjs'), colorjsExercise);
strictEqual(await resolveExercisePath('exercises/colorjs.mjs'), colorjsExercise);
strictEqual(await resolveExercisePath('tests/e2e-libs/exercises/missing.mjs'), join(ROOT, 'tests', 'e2e-libs', 'exercises', 'missing.mjs'));

const progressLog = [];
const verdictLog = [];
const printError = console.error;
const printVerdict = globalThis.echo;
const colorLevel = chalk.level;
try {
  console.error = line => progressLog.push(line);
  chalk.level = 1;
  globalThis.echo = line => verdictLog.push(line);
  const cell = { label: 'library/unplugin/usage-global' };
  announceCell(cell);
  reportBrowserCell(cell, ['Firefox']);
  reportBrowserCell(cell, ['IE'], true);
} finally {
  console.error = printError;
  globalThis.echo = printVerdict;
  chalk.level = colorLevel;
}
deepEqual(progressLog, ['Building library/unplugin/usage-global']);
strictEqual(verdictLog[0].startsWith('FAIL '), true);
strictEqual(verdictLog[0].includes('\x1B['), true);
deepEqual(verdictLog.map(stripVTControlCharacters), [
  'FAIL library/unplugin/usage-global in Firefox',
  '  expected browser diagnostic library/unplugin/usage-global in IE',
]);

const { hasOwn } = Object;
try {
  Object.hasOwn = () => false;
  strictEqual(exerciseEqual([1], [2]), false);
  strictEqual(exerciseEqual(sparse, ['a', 'b']), false);
} finally {
  Object.hasOwn = hasOwn;
}

const { isNaN } = Number;
try {
  Number.isNaN = () => true;
  strictEqual(exerciseEqual(1, 2), false);
  strictEqual(exerciseEqual(NaN, NaN), true);
  strictEqual(exerciseEqual(NaN, null), false);
} finally {
  Number.isNaN = isNaN;
}

throws(() => assertRawCheckFloor(22), /22 checks, under the floor of 520/u);
throws(() => assertRawCheckFloor(519), /519 checks, under the floor of 520/u);
assertRawCheckFloor(520);
assertRawCheckFloor(1, true);

const previousRun = await mkdtemp(join(tmpdir(), 'e2e-libs-artifacts-'));
try {
  const manifest = join(previousRun, 'manifest.json');
  await writeFile(manifest, JSON.stringify({ cells: [] }));
  await rejects(prepare(176, 220, previousRun), /176 cells, under the floor of 220/u);
  await rejects(access(manifest), { code: 'ENOENT' });
} finally {
  try {
    await rm(previousRun, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ previousRun }: ${ error.message }`);
  }
}

const first = { label: 'first', runtime: 'passed', snapshotState: 'ok', checks: 3 };
const second = { label: 'second', runtime: 'failed', error: 'bundle failed' };
const cells = [{ label: first.label }, { label: second.label }];
const reconciled = reconcileRows(cells, [second, first]);
deepEqual(reconciled, [
  { label: 'first', runtime: 'passed', snapshotState: 'ok', checks: 3 },
  { label: 'second', runtime: 'failed', error: 'bundle failed' },
]);
deepEqual(selectRunnableCells(reconciled).map(cell => cell.label), ['first']);
throws(() => reconcileRows(cells, [first]), /expected 2 cell results/u);
throws(() => reconcileRows(cells, [first, first]), /1 unique/u);
throws(() => reconcileRows(cells, [first, { label: 'unrequested' }]), /missing result for second/u);
const longLabelPrefix = 'x'.repeat(4096);
strictEqual(checkResultProblem([{ label: `${ longLabelPrefix }actual`, pass: true }], [`${ longLabelPrefix }expected`])
  .includes('actual'), true);
strictEqual(checkResultProblem([{ label: `${ longLabelPrefix }actual`, pass: true }], [`${ longLabelPrefix }expected`])
  .includes('xxxxxxxxxxxxxxxxxxxxxxxxexpected'), true);
deepEqual(runtimeVerdict('drift', false), { runtime: 'failed', snapshotState: 'drift' });
deepEqual(runtimeVerdict('updated', false), { runtime: 'failed', snapshotState: 'updated' });
deepEqual(runtimeVerdict('ok', true), { runtime: 'failed', snapshotState: 'ok' });
deepEqual(runtimeVerdict('providers agree', false), { runtime: 'passed', snapshotState: 'providers agree' });

const checkerPath = join(HERE, 'exercises', 'checks.mjs');
strictEqual(isExerciseChecker(checkerPath), true);
strictEqual(isExerciseChecker('exercises/checks.mjs'), false);
strictEqual(isExerciseChecker(`\0${ checkerPath }`), false);
strictEqual(isExerciseChecker(`${ checkerPath }?commonjs-proxy`), false);
strictEqual(isExerciseChecker(`${ checkerPath }/`), false);
if (process.platform === 'win32') strictEqual(isExerciseChecker(checkerPath.toUpperCase()), true);
const legacy = join(HERE, 'node_modules', 'core-js-pure', 'modules', 'es.array.map.js');
const pure = join(ROOT, 'packages', 'core-js-pure', 'modules', 'es.array.map.js');
const global = join(ROOT, 'packages', 'core-js', 'modules', 'es.array.map.js');
const nestedInWorkspace = join(ROOT, 'packages', 'core-js', 'node_modules', 'three', 'index.js');
strictEqual(isCoreJsModule(pure), true);
if (process.platform === 'win32') {
  strictEqual(isCoreJsModule(join(ROOT.toUpperCase(), 'packages', 'core-js', 'index.js')), true);
  strictEqual(isCoreJsModule(join(ROOT.toUpperCase(), 'PACKAGES', 'CORE-JS', 'index.js')), true);
}
strictEqual(isCoreJsModule(legacy), true);
const otherCheckout = join(parse(ROOT).root, `${ basename(ROOT) }-sibling`);
strictEqual(isCoreJsModule(join(otherCheckout, 'packages', 'core-js', 'index.js')), false);
strictEqual(isCoreJsModule(join(otherCheckout, 'node_modules', 'fixture', 'packages', 'core-js', 'tests', 'exercise.mjs')), false);
strictEqual(isCoreJsModule(nestedInWorkspace), false);
for (const { snapshot } of allCells([{ name: 'example' }])) {
  if (snapshot) strictEqual(isSnapshotName(snapshot), true);
}
// A previously emitted suffix stays recognizable after its phase is removed.
strictEqual(isSnapshotName('minimatch.unplugin.usage-global.pre+post.txt'), true);
strictEqual(isSnapshotName('minimatch.unplugin.usage-global.notes.txt'), false);
strictEqual(isSnapshotName('retired.lib.unplugin.usage-pure.pre+post.txt'), true);
strictEqual(isSnapshotName('review-notes.md'), false);
strictEqual(isSnapshotName('notes about.babel-plugin.usage-global.txt'), false);
strictEqual(isSnapshotName('.babel-plugin.usage-global.txt'), false);
const chunk = { modules: { [legacy]: { renderedLength: 199_000 }, [nestedInWorkspace]: { renderedLength: 50_000 }, [pure]: { renderedLength: 2_000 } } };
throws(() => assertWorkspacePayload({ chunk }, 'XRegExp'), /only 2000b of workspace core-js/u);
chunk.modules[global] = { renderedLength: 8_000 };
assertWorkspacePayload({ chunk }, 'XRegExp');
if (process.platform === 'win32') {
  assertWorkspacePayload({ chunk: { modules: { [join(ROOT.toUpperCase(), 'PACKAGES', 'CORE-JS', 'index.js')]: { renderedLength: 10_000 } } } }, 'XRegExp');
}

const warn = makeStrictWarn('core-js-unplugin');
const sibling = { code: 'PLUGIN_WARNING', plugin: 'core-js-unplugin-helper', message: 'sibling warning' };
let forwarded;
warn(sibling, warning => { forwarded = warning; });
strictEqual(forwarded, sibling);
throws(() => warn({ code: 'IMPORT_IS_UNDEFINED', message: 'absent export' }), /IMPORT_IS_UNDEFINED: absent export/u);
for (const plugin of ['core-js-unplugin', 'core-js-unplugin:post']) {
  throws(() => warn({ ...sibling, plugin }), /sibling warning/u);
}

const { warn: logWarning } = console;
const warnings = [];
try {
  console.warn = message => warnings.push(message);
  await rejects(async () => {
    try {
      throw new Error('generation failed');
    } finally {
      await closeRollupBundle({ async close() { throw new Error('cleanup failed'); } });
    }
  }, /generation failed/u);
} finally {
  console.warn = logWarning;
}
deepEqual(warnings, ['could not close Rollup bundle: cleanup failed']);

const label = '\u2028\u2029<!--<script></script>';
const script = cellScript(label, [label]);
assertES5(script, 'generated cell script');
const window = {};
runInNewContext(script, { window });
strictEqual(window.E2E_CELL.label, label);
strictEqual(window.E2E_CELL.timeout, RUN_TIMEOUT_MS);
strictEqual(window.E2E_CELL.expected[0], label);
strictEqual(script.includes('<'), false);

const browserPrograms = (await Promise.all(['trap.js', 'shared.js']
  .map(name => readFile(join(HERE, 'harness', name), 'utf8')))).join('\n');
const E2E = { run: () => ({ checks: { length: 1 } }) };
const events = new Map();
window.addEventListener = (type, handler) => events.set(type, handler);
runInNewContext(browserPrograms, { window, E2E, setTimeout });
function browserRun() {
  return new Promise((resolve, reject) => window.e2eRun(resolve, reject));
}
await rejects(browserRun, /did not return a checks array/u);
E2E.run = () => ({ checks: sparse });
await rejects(browserRun, /malformed check at index 0/u);
let diagnosticReads = 0;
const diagnosticSymbol = Symbol('slot');
const symbolArray = [];
Object.defineProperty(symbolArray, diagnosticSymbol, {
  enumerable: true,
  get() { diagnosticReads++; },
});
const nestedAccessor = {
  symbolArray,
  '[Symbol(slot)]': 'existing key',
  get [diagnosticSymbol]() {
    diagnosticReads++;
    throw new Error('symbol getter');
  },
  get slot() {
    diagnosticReads++;
    throw new Error('diagnostic getter');
  },
};
diagnostic.check('nested accessor', { extra: nestedAccessor }, {});
E2E.run = () => diagnostic;
const browserRows = await browserRun();
const pushed = [];
const driver = { ...window, E2E_FRAMES: [{ label: 'cell', frame: 'frame.html' }] };
runInNewContext(await readFile(join(HERE, 'harness/qunit.js'), 'utf8'), {
  window: driver,
  document: {
    getElementsByTagName: () => [{ src: '/test/frames.js' }],
    createElement: () => ({}),
    body: { appendChild() { driver.e2eFrameDone('cell', ['length', 'removed', 'nested accessor'], undefined, browserRows, null); } },
  },
  QUnit: {
    config: {},
    test(cellLabel, run) {
      strictEqual(cellLabel, 'cell');
      run({
        timeout() { /* synchronous frame */ },
        async: () => () => { /* synchronous frame */ },
        strictEqual,
        ok: (value, message) => strictEqual(value, true, message),
        pushResult: result => pushed.push({ ...result }),
      });
    },
  },
});
deepEqual(structuredClone(pushed), [
  { message: 'cell - length at [length]', result: false, actual: 128, expected: 129 },
  { message: 'cell - removed at [x] (missing on expected)', result: false, actual: '<removed during enumeration>', expected: '<missing>' },
  { message: 'cell - nested accessor at [extra] (missing on expected)', result: false, actual: {
    slot: '<accessor>',
    '[Symbol(slot)]': 'existing key',
    '[Symbol(slot)]#': '<accessor>',
    symbolArray: { length: 0, '[Symbol(slot)]': '<accessor>' },
  }, expected: '<missing>' },
]);
strictEqual(pushed[2].actual[diagnosticSymbol], '<accessor>');
strictEqual(pushed[2].actual.symbolArray[diagnosticSymbol], '<accessor>');
strictEqual(diagnosticReads, 0);
const valid = [{ label: 'working', pass: true }];
E2E.run = () => ({ checks: valid });
strictEqual((await browserRun())[0].label, valid[0].label);
E2E.run = () => {
  const check = { label: 'first', pass: false };
  // eslint-disable-next-line unicorn/no-thenable -- exercise the browser's thenable boundary
  return { then(resolve, reject) {
    resolve({ checks: [check] });
    check.pass = true;
    reject(new Error('late thenable rejection'));
  } };
};
strictEqual((await browserRun())[0].pass, false);
const diagnosticValue = { fields: [2] };
const editedDifference = { path: '[length]' };
const diagnosticProxy = new Proxy(diagnosticValue, {
  ownKeys(target) {
    editedDifference.path = '[mutated]';
    editedDifference.missing = 'actual';
    return Reflect.ownKeys(target);
  },
});
editedDifference.pair = [1, diagnosticProxy];
E2E.run = () => ({
  // eslint-disable-next-line unicorn/no-thenable -- mutate the diagnostic after resolving
  then(resolve) {
    resolve({ checks: [{ label: 'original', pass: false, difference: editedDifference }] });
    editedDifference.path = '[wrong]';
    editedDifference.pair[0] = 91;
    diagnosticValue.fields[0] = 92;
    editedDifference.missing = 'expected';
  },
});
deepEqual(structuredClone(window.e2eCheckResult((await browserRun())[0])), {
  result: false,
  actual: 1,
  expected: { fields: [2] },
  message: 'original at [length]',
});
for (const replace of [false, true]) {
  const self = {
    checks: valid,
    // eslint-disable-next-line unicorn/no-thenable -- a thenable can change before the next adoption
    then(resolve) {
      // eslint-disable-next-line unicorn/no-thenable -- exercise replacement of the original then
      if (replace) Object.defineProperty(self, 'then', { value: deliver => deliver({ checks: valid }) });
      else delete self.then;
      resolve(self);
    },
  };
  E2E.run = () => self;
  strictEqual((await browserRun())[0].label, valid[0].label);
}
let remaining = 1;
// eslint-disable-next-line unicorn/no-thenable -- a fixed then method can settle on a later call
const stateful = Object.freeze({ then(resolve) { resolve(remaining-- ? stateful : { checks: valid }); } });
E2E.run = () => stateful;
strictEqual((await browserRun())[0].label, valid[0].label);
for (const shape of ['self', 'mutual', 'fresh']) {
  let pendingJobs = 0;
  function advance(resolve) {
    if (++pendingJobs === 1000) return; // The control must finish even if no timer is allowed to run.
    if (shape === 'fresh') resolve(makeThenable());
    else resolve(shape === 'mutual' && pendingJobs % 2 ? tail : loop);
  }
  function makeThenable() {
    // eslint-disable-next-line unicorn/no-thenable -- both cyclic and freshly allocated thenables use this method
    return { then: advance };
  }
  const loop = makeThenable();
  const tail = makeThenable();
  const busyWindow = { queueMicrotask, addEventListener() { /* only the timer is relevant */ } };
  const busy = runInNewContext(`${ browserPrograms }\n window`, { window: busyWindow, E2E: { run: () => loop }, setTimeout });
  const unexpected = [];
  function recordUnexpected(result) { unexpected.push(result); }
  const cancelPending = busy.e2eRun(recordUnexpected, recordUnexpected);
  await new Promise(resolve => setTimeout(resolve, 0));
  cancelPending();
  const jobsAtCancel = pendingJobs;
  strictEqual(jobsAtCancel > 0 && jobsAtCancel < 1000, true, shape);
  await new Promise(resolve => setTimeout(resolve, 0));
  strictEqual(pendingJobs, jobsAtCancel, shape);
  deepEqual(unexpected, []);
}
const hiddenPair = Object.defineProperty(new Array(3), 1, { value: 17, writable: true });
E2E.run = () => ({
  // eslint-disable-next-line unicorn/no-thenable -- mutate the hidden slot after it is observed
  then(resolve) {
    resolve({ checks: [{ label: 'hidden', pass: false, difference: { path: '[1]', pair: [hiddenPair, null] } }] });
    hiddenPair[1] = 18;
  },
});
const hiddenDiagnostic = window.e2eCheckResult((await browserRun())[0]).actual;
strictEqual(hiddenDiagnostic.length, 3);
strictEqual(Object.hasOwn(hiddenDiagnostic, 0), false);
strictEqual(Object.getOwnPropertyDescriptor(hiddenDiagnostic, 1).value, 17);
const shorter = new Proxy([17, 18], { get: (array, key) => key === 'length' ? 1 : Reflect.get(array, key) });
E2E.run = () => ({ checks: [{ label: 'shorter', pass: false, difference: { pair: [shorter, null] } }] });
const shorterDiagnostic = window.e2eCheckResult((await browserRun())[0]).actual;
strictEqual(shorterDiagnostic.length, 1);
strictEqual(shorterDiagnostic[1], 18);
let ownKeysCalls = 0;
const uninspectable = new Proxy({ field: 17 }, {
  ownKeys() {
    ownKeysCalls++;
    throw new Error('keys unavailable');
  },
});
E2E.run = () => ({ checks: [{ label: 'aliased', pass: false, difference: { pair: [uninspectable, uninspectable] } }] });
const uninspectableDiagnostic = window.e2eCheckResult((await browserRun())[0]);
strictEqual(uninspectableDiagnostic.actual, uninspectable);
strictEqual(uninspectableDiagnostic.expected, uninspectable);
strictEqual(ownKeysCalls, 1);
let reflected = 0;
const opaqueTarget = { field: 17, second: 18 };
const opaque = new Proxy(opaqueTarget, {
  getOwnPropertyDescriptor(target, key) {
    if (++reflected === 2) throw new Error('descriptor unavailable');
    return Reflect.getOwnPropertyDescriptor(target, key);
  },
});
E2E.run = () => ({
  // eslint-disable-next-line unicorn/no-thenable -- mutate the target after partial reflection
  then(resolve) {
    resolve({ checks: [{ label: 'partial', pass: false, difference: { pair: [opaque, opaque] } }] });
    opaqueTarget.field = 99;
  },
});
const opaqueDiagnostic = window.e2eCheckResult((await browserRun())[0]);
strictEqual(opaqueDiagnostic.actual, opaqueDiagnostic.expected);
strictEqual(opaqueDiagnostic.actual.field, 17);
strictEqual(opaqueDiagnostic.actual.second, '<uninspectable>');
strictEqual(reflected, 2);
const opaqueLengthTarget = [10, 20];
const opaqueLengthProxy = new Proxy(opaqueLengthTarget, {
  get(_target, key) { throw new Error(`unavailable ${ String(key) } read`); },
  getOwnPropertyDescriptor(target, key) {
    if (key === 'length') throw new Error('length descriptor unavailable');
    return Reflect.getOwnPropertyDescriptor(target, key);
  },
});
E2E.run = () => ({
  // eslint-disable-next-line unicorn/no-thenable -- mutate array indices after partial reflection
  then(resolve) {
    resolve({ checks: [{ label: 'opaque length', pass: false, difference: { pair: [opaqueLengthProxy, null] } }] });
    opaqueLengthTarget[0] = 99;
  },
});
const opaqueLengthDiagnostic = window.e2eCheckResult((await browserRun())[0]).actual;
strictEqual(opaqueLengthDiagnostic.length, '<uninspectable>');
strictEqual(opaqueLengthDiagnostic[0], 10);
strictEqual(opaqueLengthDiagnostic[1], 20);
const descriptorLengthTarget = [10, 20];
const descriptorLengthProxy = new Proxy(descriptorLengthTarget, {
  get(_target, key) { throw new Error(`unavailable ${ String(key) } read`); },
});
E2E.run = () => ({
  // eslint-disable-next-line unicorn/no-thenable -- mutate array indices after descriptor fallback
  then(resolve) {
    resolve({ checks: [{ label: 'descriptor length', pass: false, difference: { pair: [descriptorLengthProxy, null] } }] });
    descriptorLengthTarget[0] = 99;
  },
});
const descriptorLengthDiagnostic = window.e2eCheckResult((await browserRun())[0]).actual;
strictEqual(Array.isArray(descriptorLengthDiagnostic), true);
strictEqual(descriptorLengthDiagnostic.length, 2);
strictEqual(descriptorLengthDiagnostic[0], 10);
strictEqual(descriptorLengthDiagnostic[1], 20);
const shrinkingTarget = [17];
const shrinkingProxy = new Proxy(shrinkingTarget, {
  get(target, key, receiver) {
    if (key === 'length') target.length = 0;
    return Reflect.get(target, key, receiver);
  },
});
E2E.run = () => ({ checks: [{ label: 'length before descriptors', pass: false, difference: { pair: [shrinkingProxy, null] } }] });
const shrinkingDiagnostic = window.e2eCheckResult((await browserRun())[0]).actual;
strictEqual(Array.isArray(shrinkingDiagnostic), true);
strictEqual(shrinkingDiagnostic.length, 0);
strictEqual(Object.hasOwn(shrinkingDiagnostic, 0), false);
const protectedEvents = new Map();
const protectedWindow = {
  addEventListener: (type, handler) => protectedEvents.set(type, handler),
};
remaining = 1;
const protectedExercise = { run: () => stateful };
runInNewContext(`${ browserPrograms }
var OriginalError = Error;
Array.prototype.push = Array.isArray = Object.keys = function () {
  throw new OriginalError('bundle replaced a method');
};
Error = TypeError = String = function () {
  throw new OriginalError('bundle replaced constructor');
};`, { window: protectedWindow, E2E: protectedExercise, setTimeout });
const protectedRows = await new Promise((resolve, reject) => protectedWindow.e2eRun(resolve, reject));
strictEqual(protectedRows[0].label, valid[0].label);
strictEqual(protectedWindow.e2eReason({ message: 'boom' }), 'boom');
strictEqual(protectedWindow.e2eReason('direct'), 'direct');
const protectedSymbol = Symbol('slot');
const protectedValue = { field: 17, [protectedSymbol]: 19 };
protectedExercise.run = () => ({
  // eslint-disable-next-line unicorn/no-thenable -- the diagnostic must be independent of the original
  then(resolve) {
    resolve({ checks: [{ label: 'diagnostic', pass: false, difference: { pair: [protectedValue, null] } }] });
    protectedValue.field = 18;
  },
});
const [protectedDiagnostic] = await new Promise((resolve, reject) => protectedWindow.e2eRun(resolve, reject));
const protectedActual = protectedWindow.e2eCheckResult(protectedDiagnostic).actual;
strictEqual(protectedActual.field, 17);
strictEqual(protectedActual['[Symbol(slot)]'], 19);
protectedExercise.run = () => ({ checks: { length: 1 } });
await rejects(new Promise((resolve, reject) => protectedWindow.e2eRun(resolve, reject)), /did not return a checks array/u);
protectedExercise.run = () => ({ checks: sparse });
await rejects(new Promise((resolve, reject) => protectedWindow.e2eRun(resolve, reject)), /malformed check at index 0/u);
protectedExercise.run = null;
await rejects(new Promise((resolve, reject) => protectedWindow.e2eRun(resolve, reject)), /did not expose E2E\.run/u);
protectedExercise.run = () => new Promise(() => { /* never settles */ });
const pendingRejection = new Promise((resolve, reject) => protectedWindow.e2eRun(resolve, reject));
protectedEvents.get('unhandledrejection')({ reason: { message: 'async boom' } });
await rejects(pendingRejection, /unhandled rejection - async boom/u);
let thenReads = 0;
const oneRead = {
  // eslint-disable-next-line unicorn/no-thenable -- exercise a thenable with an accessor
  get then() {
    if (++thenReads > 1) throw new Error('then read twice');
    function then(resolve) { if (this === oneRead) resolve(Promise.resolve({ checks: valid })); }
    then.call = null;
    return then;
  },
};
E2E.run = () => oneRead;
strictEqual((await browserRun())[0].label, valid[0].label);
strictEqual(thenReads, 1);
thenReads = 0;
E2E.run = () => ({
  // eslint-disable-next-line unicorn/no-thenable -- the first resolution adopts another thenable
  then(resolve, reject) {
    resolve(oneRead);
    resolve({ checks: [] });
    reject(new Error('late outer notification'));
  },
});
strictEqual((await browserRun())[0]?.label, valid[0].label);
strictEqual(thenReads, 1);
// Calling a nested thenable inline lets it observe an unfinished outer call and consumes
// one stack frame per resolution. The exercise's terminal checks still snapshot immediately.
for (const method of ['queueMicrotask', 'Promise', 'setImmediate']) {
  let scheduled = 0;
  class HostPromise extends Promise {
    // eslint-disable-next-line unicorn/no-thenable -- count jobs scheduled with the pre-bundle Promise method
    then(...args) {
      scheduled++;
      return Reflect.apply(Promise.prototype.then, this, args);
    }
  }
  const realm = {
    [method]: method === 'Promise' ? HostPromise : job => {
      scheduled++;
      globalThis[method](job);
    },
    addEventListener() { /* no independent rejection in this probe */ },
  };
  const check = { label: 'ready', pass: false };
  let chain = { checks: [check] };
  const depth = 5000;
  for (let index = 0; index < depth; index++) {
    const next = chain;
    chain = {
      // eslint-disable-next-line unicorn/no-thenable -- each step publishes state after resolving
      then(resolve) {
        resolve(next);
        check.pass = true;
      },
    };
  }
  runInNewContext(browserPrograms, { window: realm, E2E: { run: () => chain }, setTimeout });
  delete HostPromise.prototype.then;
  realm[method] = undefined;
  let timer;
  try {
    const rows = await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('nested thenables did not settle')), 10_000);
      realm.e2eRun(resolve, reject);
    });
    strictEqual(rows[0].pass, true);
    // The IE rejection tracker also uses the captured setImmediate after the run.
    strictEqual(scheduled, depth - 1 + Number(method === 'setImmediate'));
  } finally {
    clearTimeout(timer);
  }
}
E2E.run = () => ({
  // eslint-disable-next-line unicorn/no-thenable -- adoption must forward a nested getter failure
  then(resolve) { resolve({ get then() { throw new Error('nested getter'); } }); },
});
await rejects(browserRun, /nested getter/u);

strictEqual(window.e2eReason({
  get message() { throw new Error('no message'); },
  toString() { throw new Error('no string'); },
  name: 'reason from name',
}), 'reason from name');
events.get('unhandledrejection')({ reason: 'rejected while loading the bundle' });
await rejects(browserRun, /unhandled rejection - rejected while loading the bundle/u);
delete window.e2eUncaughtError;
E2E.run = () => new Promise(resolve => {
  queueMicrotask(() => {
    events.get('unhandledrejection')({ reason: new Error('unhandled during active run') });
    resolve({ checks: valid });
  });
});
await rejects(browserRun, /unhandled rejection - unhandled during active run/u);
delete window.e2eUncaughtError;
E2E.run = async () => {
  window.onerror = () => true;
  events.get('error')({ message: 'uncaught in frame', filename: 'bundle.js', lineno: 20 });
  return { checks: valid };
};
await rejects(browserRun, /uncaught in frame \(bundle\.js:20\)/u);
delete window.e2eUncaughtError;
E2E.run = () => new Promise(() => { /* never settles */ });
let pendingError;
window.e2eRun(() => {
  throw new Error('pending exercise completed');
}, reason => { pendingError = reason; });
events.get('error')({ message: 'pending failure', filename: 'pending.js', lineno: 3 });
strictEqual(pendingError?.message, 'pending failure (pending.js:3)');
for (const mode of [7, 8, 10, 11, undefined]) {
  const document = { documentMode: mode };
  const realm = { document, addEventListener() { /* unused */ } };
  runInNewContext(browserPrograms, { window: realm, document, setTimeout });
  strictEqual(realm.e2eCompatibilityMode(), mode === 11 ? undefined : mode);
}

const banner = { innerText: '' };
const legacyRows = [{ tag: 'tr', preflight: true }, { tag: 'tr', preflight: true }];
const legacyTbody = {
  get firstChild() { return legacyRows[0] || null; },
  removeChild(child) {
    const index = legacyRows.indexOf(child);
    if (index !== -1) legacyRows.splice(index, 1);
  },
  appendChild(child) { legacyRows.push(child); },
  set innerHTML(_value) { throw new Error('Unknown runtime error'); },
};
const legacyTable = { getElementsByTagName: tag => tag === 'tbody' ? [legacyTbody] : [] };
const legacyDocument = {
  documentMode: 8,
  getElementById: id => id === 'banner' ? banner : id === 'tbl' ? legacyTable : null,
  createElement: tag => ({ tag, children: [], innerText: '', appendChild(child) { this.children.push(child); } }),
};
let frameResult;
const compatibilityWindow = {
  document: legacyDocument,
  parent: { e2eFrameDone: (...args) => { frameResult = args; } },
};
// IE5/IE7 modes parse the inlined harness scripts as ES3 before documentMode checks run.
parseJS(browserPrograms + script, { ecmaVersion: 3 });
for (const name of ['frame.js', 'banner.js']) {
  const entry = await readFile(join(HERE, 'harness', name), 'utf8');
  parseJS(entry, { ecmaVersion: 3 });
  const oldNatives = 'delete Function.prototype.bind; Object.getOwnPropertyDescriptor = function () { throw Error("not a DOM node"); };';
  runInNewContext(oldNatives + browserPrograms + script + entry, { window: compatibilityWindow, document: legacyDocument });
}
deepEqual(frameResult.slice(2), [8, null, 'IE compatibility mode']);
strictEqual(banner.className, 'red');
strictEqual(banner.innerText, 'IE compatibility mode - documentMode=8');
strictEqual(legacyRows.length, 1);
strictEqual(legacyRows[0].preflight, undefined);
strictEqual(legacyRows[0].children[0].colSpan, 2);
strictEqual(legacyRows[0].children[0].innerText, 'Browser results unavailable in IE compatibility mode.');
const bannerSource = await readFile(join(HERE, 'harness', 'banner.js'), 'utf8');
const standardsBanner = { textContent: '' };
const standardsRows = [{ tag: 'tr', preflight: true }, { tag: 'tr', preflight: true }];
const standardsTbody = {
  get firstChild() { return standardsRows[0] || null; },
  removeChild(child) {
    const index = standardsRows.indexOf(child);
    if (index !== -1) standardsRows.splice(index, 1);
  },
  appendChild(child) { standardsRows.push(child); },
  set innerHTML(_value) { throw new Error('Unknown runtime error'); },
};
const standardsDocument = {
  getElementById: id => id === 'banner' ? standardsBanner : id === 'tbl' ? { getElementsByTagName: () => [standardsTbody] } : null,
  createElement: tag => ({ tag, children: [], textContent: '', appendChild(child) { this.children.push(child); } }),
};
const standardsWindow = { document: standardsDocument, addEventListener() { /* unused */ } };
const standardsScript = cellScript('banner-render', ['working']);
const renderTimers = [];
runInNewContext(browserPrograms + standardsScript + bannerSource, {
  window: standardsWindow,
  document: standardsDocument,
  E2E: { run: () => ({ checks: valid }) },
  setTimeout: (job, delay) => { if (!delay) renderTimers.push(job); },
});
for (let index = 0; index < renderTimers.length; index++) renderTimers[index]();
strictEqual(standardsBanner.className, 'green');
strictEqual(standardsRows.length, 1);
strictEqual(standardsRows[0].preflight, undefined);
strictEqual(standardsRows[0].children[0].textContent, 'working');

// The exercise's rejection and the native marker share a tracker. Timers can run before
// either event. Only the marker itself may release a pending verdict.
function runTasks(tasks) {
  for (const task of tasks) task();
  tasks.length = 0;
}
const timers = [];
const pendingRejections = [];
const rejectionEvents = new Map();
let prevented = 0;
let stopped = 0;
function dispatch(promise, reason) {
  rejectionEvents.get('unhandledrejection')({
    promise,
    reason,
    preventDefault() { prevented++; },
    stopImmediatePropagation() { stopped++; },
  });
}
const modernExercise = { run: () => ({ checks: valid }) };
const modern = {
  PromiseRejectionEvent: class {},
  Promise: class {
    constructor(executor) {
      executor(undefined, reason => pendingRejections.push(() => dispatch(this, reason)));
    }
  },
  addEventListener: (type, handler) => rejectionEvents.set(type, handler),
};
runInNewContext(browserPrograms, {
  window: modern,
  // A queued toggle can run while WebKit still holds the rejection.
  document: { createElement: () => ({
    ontoggle: null,
    get open() { return false; },
    set open(value) { if (value) timers.push(this.ontoggle); },
  }) },
  E2E: modernExercise,
  setTimeout: task => timers.push(task),
});
const verdict = new Promise((resolve, reject) => modern.e2eRun(resolve, reject));
pendingRejections.push(() => dispatch({}, 'same-turn rejection'));
runTasks(timers);
strictEqual(pendingRejections.length, 2);
runTasks(pendingRejections);
await rejects(verdict, /unhandled rejection - same-turn rejection/u);
strictEqual(prevented, 1);
strictEqual(stopped, 1);
delete modern.e2eUncaughtError;
modernExercise.run = () => {
  pendingRejections.push(() => dispatch({}, 'same-turn independent failure'));
  throw new Error('known failure');
};
const afterThrow = new Promise((resolve, reject) => modern.e2eRun(resolve, reject));
runTasks(timers);
runTasks(pendingRejections);
await rejects(afterThrow, /unhandled rejection - same-turn independent failure/u);

for (const nativeImmediate of [true, false]) {
  const immediates = [];
  function schedule(task) {
    return immediates.push(task);
  }
  const legacyWindow = {
    setImmediate: nativeImmediate ? schedule : undefined,
    addEventListener: (type, handler) => rejectionEvents.set(type, handler),
  };
  const legacyExercise = {
    run() {
      schedule(() => rejectionEvents.get('unhandledrejection')({ reason: 'legacy independent failure' }));
      throw new Error('known failure');
    },
  };
  runInNewContext(browserPrograms, { window: legacyWindow, E2E: legacyExercise, setTimeout: task => timers.push(task) });
  legacyWindow.setImmediate = nativeImmediate ? undefined : schedule;
  const legacyThrow = new Promise((resolve, reject) => legacyWindow.e2eRun(resolve, reject));
  runTasks(timers);
  strictEqual(immediates.length, 2);
  runTasks(immediates);
  await rejects(legacyThrow, /unhandled rejection - legacy independent failure/u);
}
strictEqual(modern.e2eLabelProblem(valid, ['working', 'lost']), 'check #2 expected "lost" from the raw exercise, got no check');
strictEqual(modern.e2eLabelProblem(valid, ['working']), null);

const colorjsLabels = ['percent_parse', 'gamut', 'delta_e'];
const colorjsChecks = colorjsLabels.map(name => ({ label: name, pass: true }));
strictEqual(checkResultProblem(colorjsChecks, colorjsLabels), null);
strictEqual(checkResultProblem([colorjsChecks[0], colorjsChecks[2]], colorjsLabels), 'check #2 expected "gamut" from the raw exercise, got "delta_e"');
strictEqual(checkResultProblem([colorjsChecks[1]], ['gamut', 'delta_e']), 'check #2 expected "delta_e" from the raw exercise, got no check');
strictEqual(checkResultProblem(colorjsChecks.slice(1), ['gamut']), 'unexpected check "delta_e" at #2');
strictEqual(checkResultProblem([{ label: 'gamut', pass: 'false' }], ['gamut']), 'run() returned a malformed check at index 0');

const cleanSandbox = { console, setTimeout };
strictEqual(assertCleanSandbox(cleanSandbox), cleanSandbox);
throws(
  () => assertCleanSandbox({ console, queueMicrotask }),
  /the stripped sandbox must not copy ponyfilled host globals/,
);
throws(
  () => assertCleanSandbox(Object.defineProperty({}, 'queueMicrotask', { value: queueMicrotask })),
  /the stripped sandbox must not copy ponyfilled host globals/,
);
strictEqual(Object.hasOwn(definitions.globals, 'setTimeout'), false);
try {
  definitions.globals.setTimeout = true;
  await rejects(
    import(`${ new URL('./stripped-realm.mjs', import.meta.url).href }?load-guard`),
    /the stripped sandbox must not copy ponyfilled host globals/,
  );
} finally {
  delete definitions.globals.setTimeout;
}

// Run child probes under bare node so lingering handles, missing zx globals, and Windows platform mocks stay isolated.
// Own the probe temp directory here so an outer execFile timeout still removes it in finally.
const probeDir = await mkdtemp(join(tmpdir(), 'core-js-e2e-probe-'));
try {
  await promisify(execFile)(process.execPath, [fileURLToPath(new URL('./suite-probe.mjs', import.meta.url)), probeDir], {
    timeout: 90_000 + 2 * CHILD_STOP_TIMEOUT_MS,
  });
  await promisify(execFile)(process.execPath, [fileURLToPath(new URL('./windows-cleanup-probe.mjs', import.meta.url))], {
    timeout: 60_000,
  });
} finally {
  try {
    await rm(probeDir, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ probeDir }: ${ error.message }`);
  }
}
