import { deepEqual, rejects, strictEqual, throws } from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, isAbsolute, join, parse, relative } from 'node:path';
import { mock } from 'node:test';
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

// A child makes lingering handles observable without leaving them in the raw tier.
const strippedModule = new URL('./stripped-realm.mjs', import.meta.url).href;
const rawModule = new URL('./raw-exercise.mjs', import.meta.url).href;
const highlightModule = new URL('./exercises/highlight.mjs', import.meta.url).href;
const probe = `
  import { deepEqual, doesNotMatch, match, rejects, throws } from 'node:assert/strict';
  import { fork } from 'node:child_process';
  import { once } from 'node:events';
  import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
  import { createServer } from 'node:net';
  import { createRequire } from 'node:module';
  import { join } from 'node:path';
  import { pathToFileURL } from 'node:url';
  import { preflight } from ${ JSON.stringify(new URL('./preflight.mjs', import.meta.url).href) };
  import { CHILD_STOP_TIMEOUT_MS, runWithDeadline, waitWithin } from ${ JSON.stringify(new URL('./deadline.mjs', import.meta.url).href) };
  import { errorReason } from ${ JSON.stringify(new URL('./diagnostics.mjs', import.meta.url).href) };
  import { rawChecks, runRaw } from ${ JSON.stringify(rawModule) };
  import { runStripped, strippedFails, strippedLeg } from ${ JSON.stringify(strippedModule) };
  const { run: highlight } = await import(${ JSON.stringify(highlightModule) });
  const hljs = createRequire(${ JSON.stringify(highlightModule) })('highlight.js');
  hljs.unregisterLanguage('ada');
  const grammar = highlight().checks.find(check => check.label === 'grammar_registry');
  deepEqual(grammar.actual, { missing: ['ada'], unexpected: [] });
  deepEqual(grammar.pass, false);
  hljs.getLanguage('abnf').unicodeRegex = true;
  const compiled = highlight().checks.find(check => check.label === 'compiled');
  deepEqual(compiled.actual.skipped, ['abnf', 'haskell', 'python', 'xml']);
  deepEqual(compiled.pass, false);

  const getter = 'this.E2E={run(){let reads=0; return {checks:[{label:"x",get pass(){return reads++ > 0;}}]};}};';
  deepEqual((await preflight(getter, 'single-read'))[0].pass, false);
  deepEqual((await strippedLeg(getter, 'single-read', ['x'])).checksFailed, true);
  const longLabel = '\u{1F30D}'.repeat(40_000);
  const bundle = 'console.log("library ready"); const value = { large: 1n }; value.self = value;'
    + 'this.E2E = { run() { setInterval(() => {}, 60000); return { checks: [{ label: '
    + JSON.stringify(longLabel) + ', pass: true, actual: value, expected: value }] }; } };';
  deepEqual(await preflight(bundle, 'ipc'), [{ label: longLabel, pass: true, failure: null }]);
  await rejects(preflight('this.E2E = { run() { return { checks: [{ label:"x", pass: Object(true) }] }; } };', 'type'),
    /malformed check/);
  await rejects(preflight('this.E2E = { run() { Promise.reject(new Error("late")); return { checks: [] }; } };', 'reject'),
    /unhandled rejection - late/);

  const scratch = await mkdtemp(join(process.argv[2], 'deadline-'));
  try {
    const stalled = join(scratch, 'stalled.mjs');
    await writeFile(stalled, 'export function run() { process.exit(23); }');
    await rejects(rawChecks(stalled), /exited with code 23 without a result/);
    // Windows reports a numeric exit code when a process terminates itself with SIGTERM.
    if (process.platform !== 'win32') {
      await writeFile(stalled, 'export function run() { process.kill(process.pid, "SIGTERM"); }');
      await rejects(rawChecks(stalled), /exited with SIGTERM without a result/);
    }
    const progress = join(scratch, 'progress.mjs');
    await writeFile(progress, 'export function run() { process.send({ action: "progress" });'
      + 'return { checks: [{ label: "ok", pass: true }] }; }');
    deepEqual(await rawChecks(progress), [{ label: 'ok', pass: true, failure: null }]);
    await writeFile(stalled, 'export function run() { process.send({ waiting: process.pid });'
      + 'Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 30000); }');
    const supervised = fork(new URL(${ JSON.stringify(new URL('./deadline-child.mjs', import.meta.url).href) }), { execArgv: [] });
    const exited = once(supervised, 'exit');
    const waiting = new Promise(resolve => supervised.on('message', message => {
      if (message.waiting) resolve(message.waiting);
    }));
    let exercisePid;
    try {
      supervised.send({ module: pathToFileURL(stalled).href, method: 'run', args: [] });
      exercisePid = await waitWithin(waiting, 5000);
      if (!exercisePid) throw new Error('exercise never entered the blocking call');
      supervised.disconnect();
      deepEqual(await waitWithin(exited, CHILD_STOP_TIMEOUT_MS), [0, null]);
      throws(() => process.kill(exercisePid, 0), { code: 'ESRCH' });
      exercisePid = undefined;
    } finally {
      if (supervised.exitCode === null && supervised.signalCode === null) supervised.kill('SIGKILL');
      if (exercisePid) {
        try { process.kill(exercisePid, 'SIGKILL'); }
        catch (error) { if (error.code !== 'ESRCH') console.warn('could not stop supervised exercise:', error.message); }
      }
      await exited;
    }
    const observed = join(scratch, 'observed.mjs');
    let caseId = 0;
    // Pure snapshot/determinism cases run in-process on unique files so ESM caching never shares state across calls.
    async function runRawSource(source, { repeat = false, name = 'observed.mjs' } = {}) {
      const file = join(scratch, 'case-' + (++caseId) + '.mjs');
      await writeFile(file, source);
      return runRaw(file, name, repeat, () => {});
    }
    deepEqual(await runRawSource('export function run() { let reads = 0; const actual = new Proxy([1], {'
      + ' get(target, key) { if (key === "length" && ++reads > 1) throw Error("read length twice"); return target[key]; }'
      + ' }); return { checks: [{ label: "array", pass: true, actual }] }; }', { repeat: true }),
      [{ label: 'array', pass: true, failure: null }]);
    await rejects(runRawSource('let length = 0; export function run() { const observedLength = length++;'
      + 'const actual = new Proxy([42], { get(target, key) { return key === "length" ? observedLength : target[key]; } });'
      + 'return { checks: [{ label: "array", pass: true, actual }] }; }', { repeat: true }),
      /at .*length.*0 on the first run and at .*length.*1 on the second/);
    await writeFile(observed, 'export function run() { const actual = new Array(0xffffffff);'
      + 'Object.defineProperty(actual, 42, { value: 1 });'
      + 'return { checks: [{ label: "sparse", pass: true, actual }] }; }');
    deepEqual(await rawChecks(observed, { repeat: true, timeout: 2000 }), [{ label: 'sparse', pass: true, failure: null }]);
    await writeFile(observed, 'const names = Object.getOwnPropertyNames; const actual = []; let reads = 0;'
      + 'for (let i = 0; i < 1024; i++) actual[i * 2048] = { nested: { n: i } };'
      + 'Object.getOwnPropertyNames = value => {'
      + 'if (value === actual && ++reads > 8) throw Error("repeated sparse enumeration"); return names(value); };'
      + 'export function run() { return { checks: [{ label: "records", pass: true, actual }] }; }');
    deepEqual(await rawChecks(observed, { repeat: true }), [{ label: 'records', pass: true, failure: null }]);
    // One accessor can add a distant slot. Finding it must not require probing every hole.
    await writeFile(observed, 'const actual = []; let version = 0;'
      + 'for (let i = 0; i < 1024; i++) actual[i * 1024] = i;'
      + 'Object.defineProperty(actual, 0, { get() { actual[900001] = version; return 0; } });'
      + 'const descriptor = Object.getOwnPropertyDescriptor; let probes = 0;'
      + 'Object.getOwnPropertyDescriptor = (target, key) => {'
      + 'if (target === actual && ++probes > 8192) throw Error("unbounded sparse probes"); return descriptor(target, key); };'
      + 'export function run() { version++; return { checks: [{ label: "sparse getter", pass: true, actual }] }; }');
    await rejects(rawChecks(observed, { repeat: true }), /900001.*1 on the first run.*2 on the second/);
    for (const actualCode of [
      'new Proxy([1, ++value], { ownKeys: () => ["0", "length"] })',
      'Object.defineProperty(Array(2), "0", { get() { this[1] = ++value; return 1; } })',
      'Object.assign(Array(0xffffffff), { 0: { inner: { get field() { actual[1] = ++value; return null; } } } })',
      'Object.assign(Array(0xffffffff), { 0: { toJSON() { actual[1] = ++value; return null; } } })',
    ]) {
      await writeFile(observed, 'let value = 1; export function run() { const actual = ' + actualCode
        + '; return { checks: [{ label: "index", pass: true, actual }] }; }');
      await rejects(rawChecks(observed, { repeat: true, timeout: 2000 }), /index.*at \\[1\\] 2 on the first run and at \\[1\\] 3 on the second/);
    }
    await rejects(runRawSource('let count = 0; export function run() { const actual = new Array(1000000);'
      + 'if (++count === 2) Object.defineProperty(actual, 42, { value: undefined });'
      + 'return { checks: [{ label: "sparse", pass: true, actual }] }; }', { repeat: true }),
      /'sparse' gave.*42.*<missing>.*undefined/);
    const tagUnavailable = 'export function run() {'
      + 'const actual = { get [Symbol.toStringTag]() { throw Error("tag unavailable"); } };'
      + 'return { checks: [{ label: "mismatch", pass: false, actual, expected: {} }] }; }';
    deepEqual(await runRawSource(tagUnavailable, { repeat: true }), await runRawSource(tagUnavailable));
    const checkerImport = 'import { checker } from '
      + JSON.stringify(${ JSON.stringify(new URL('./exercises/checks.mjs', import.meta.url).href) }) + ';';
    for (const label of ['cost', 'Symbol.for("cost")']) {
      const key = label === 'cost' ? 'cost' : '[' + label + ']';
      const [row] = await runRawSource(checkerImport + 'export function run() { const result = checker();'
        + ' result.check("price", { get ' + key + '() { throw Error("unreadable cost"); } }, {}); return result; }',
        { repeat: true });
      deepEqual(row.pass, false);
      match(row.failure, /price.*cost.*<accessor>.*<missing>/);
    }
    await rejects(runRawSource(checkerImport + 'let price = 0; export function run() { const result = checker();'
      + ' result.check("price", { price: ++price, get cost() { throw Error("unreadable"); } }, { price: 0, cost: null });'
      + ' return result; }', { repeat: true }), /price.*1 on the first run.*2 on the second/);
    deepEqual(await runRawSource('export function run() { let reads = 0; const difference = {'
      + ' get pair() { if (++reads > 1) throw Error("read the recorded pair twice"); return [1, 2]; } };'
      + ' return { checks: [{ label: "captured", pass: false, difference }] }; }', { repeat: true }),
      [{ label: 'captured', pass: false, failure: 'captured actual=1 expected=2' }]);
    // The checker observes a different price each run. Both later snapshots read the same value.
    await rejects(runRawSource(checkerImport + 'let version = 0; export function run() { const result = checker(); let reads = 0; version++;'
      + ' result.check("quote", { get price() { return ++reads === 1 ? version : 7; } }, { price: 0 });'
      + ' return result; }', { repeat: true }), /quote.*reported at \\[price\\].*1 on the first run.*2 on the second/);
    await rejects(runRawSource(checkerImport + 'let version = 0; export function run() { const result = checker(); let reads = 0; version++;'
      + ' result.check("quote", { get price() { return ++reads === 1 ? "x".repeat(4096) + version : "stable"; } }, { price: 0 });'
      + ' return result; }', { repeat: true }), /quote.*reported.*offset 4096.*1.*first run.*offset 4096.*2.*second/);
    const stable = await runRawSource(checkerImport + 'let version = 0; export function run() { const result = checker();'
      + ' const extra = ++version === 1 ? { a: 1, b: 2 } : { b: 2, a: 1 };'
      + ' result.check("order", { extra }, {}); result.check("error", { extra: new Error("bad input") }, {}); return result; }',
      { repeat: true });
    deepEqual(stable.map(check => check.pass), [false, false]);
    match(stable[1].failure, /bad input/);
    // Replaying the root getter changes the object the checker already observed.
    const replayGetter = checkerImport + 'export function run() { const result = checker(); const item = { price: 1 }; let reads = 0;'
      + ' result.check("price", { get item() { if (++reads > 1) item.price = 2; return item; } }, { item: null }); return result; }';
    const originalPrice = await runRawSource(replayGetter);
    match(originalPrice[0].failure, /price: 1/);
    deepEqual(await runRawSource(replayGetter, { repeat: true }), originalPrice);
    const partialSource = checkerImport + 'let version = 0; export function run() { const result = checker(); let reads = 0;'
      + ' const item = new Proxy({ before: 1, opaque: 0, price: ++version }, { getOwnPropertyDescriptor(target, key) {'
      + ' if (key === "opaque") throw Error("unavailable descriptor"); return Reflect.getOwnPropertyDescriptor(target, key); } });'
      + ' result.check("partial", { get item() { return ++reads === 1 ? item : 7; } }, { item: null }); return result; }';
    const [partial] = await runRawSource(partialSource);
    match(partial.failure, /before: 1/);
    match(partial.failure, /price: 1/);
    await rejects(runRawSource(partialSource, { repeat: true }), /partial.*price.*1 on the first run.*2 on the second/);
    // Reuse the same backing store so a live view cannot preserve the first run's bytes.
    await rejects(runRawSource(checkerImport + 'const bytes = new Uint8Array(1); export function run() { const result = checker();'
      + ' bytes[0]++; result.check("binary", { extra: bytes.buffer }, {}); return result; }', { repeat: true }),
      /binary.*1 on the first run.*2 on the second/);
    for (const failingRun of [1, 2]) {
      await rejects(runRawSource('let version = 0; export function run() { const actual = ++version === ' + failingRun
        + ' ? { toJSON() { throw Error("projection unavailable"); } } : { price: 7 };'
        + ' return { checks: [{ label: "projection", pass: false, actual, difference: { pair: [1, 2] } }] }; }',
        { repeat: true }), error => {
        const first = failingRun === 1 ? '<uninspectable>' : 'price: 7';
        const second = failingRun === 2 ? '<uninspectable>' : 'price: 7';
        match(error.message, new RegExp('projection.*' + first + '.*first run.*' + second + '.*on the second'));
        return true;
      });
    }
    await rejects(runRawSource('let version = 0; export function run() {'
      + ' const array = new Proxy([++version], { ownKeys: () => ["length"] });'
      + ' return { checks: [{ label: "hidden index", pass: false, difference: { pair: [array, null] } }] }; }',
      { repeat: true }), /hidden index.*\\[0\\] 1 on the first run.*2 on the second/);
    await rejects(runRawSource('let version = 0; export function run() {'
      + ' const array = new Proxy([++version], { ownKeys: () => ["length"],'
      + ' getOwnPropertyDescriptor(target, key) { const desc = Reflect.getOwnPropertyDescriptor(target, key);'
      + ' return key === "length" ? { ...desc, value: 0 } : desc; } });'
      + ' return { checks: [{ label: "observed length", pass: false, difference: { pair: [array, null] } }] }; }',
      { repeat: true }), /observed length.*\\[0\\] 1 on the first run.*2 on the second/);
    // A sparse Proxy array whose observed length drifts must surface in snapshotOperand too.
    for (const lengthSource of [
      'let version = 0; export function run() {'
        + ' const array = new Proxy([], { get(target, key, receiver) { return key === "length" ? ++version : Reflect.get(target, key, receiver); } });'
        + ' return { checks: [{ label: "length drift", pass: false, difference: { pair: [array, null] } }] }; }',
      checkerImport + 'let version = 0; export function run() { const result = checker(); let reads = 0;'
        + ' const array = new Proxy([], { get(target, key, receiver) { return key === "length" ? version : Reflect.get(target, key, receiver); } });'
        + ' version++; result.check("length drift", { get item() { return ++reads === 1 ? array : 7; } }, { item: null }); return result; }',
    ]) {
      const [lengthRow] = await runRawSource(lengthSource);
      match(lengthRow.failure, /<1 empty item>/);
      await rejects(runRawSource(lengthSource, { repeat: true }), /length drift.*\\[length\\] 1 on the first run.*2 on the second/);
    }
    // Throwing ownKeys on a Proxy array must not discard already-captured indices in snapshotOperand.
    for (const opaqueKeysSource of [
      'let version = 0; export function run() {'
        + ' const array = new Proxy([++version], { ownKeys() { throw Error("opaque keys"); } });'
        + ' return { checks: [{ label: "opaque keys array", pass: false, difference: { pair: [array, null] } }] }; }',
      checkerImport + 'let version = 0; export function run() { const result = checker(); let reads = 0;'
        + ' const array = new Proxy([++version], { ownKeys() { throw Error("opaque keys"); } });'
        + ' result.check("opaque keys array", { get item() { return ++reads === 1 ? array : 7; } }, { item: null }); return result; }',
    ]) {
      const [opaqueKeysRow] = await runRawSource(opaqueKeysSource);
      match(opaqueKeysRow.failure, /1.*'\\[\\[OwnKeys\\]\\]': '<uninspectable>'/);
      await rejects(runRawSource(opaqueKeysSource, { repeat: true }), /opaque keys array.*\\[0\\] 1 on the first run.*2 on the second/);
    }
    await rejects(runRawSource(checkerImport + 'let version = 0; export function run() { const result = checker();'
      + ' const opaque = { toJSON() { throw Error("nested projection"); } };'
      + ' result.check("nested projection", { first: 0, price: ++version, opaque }, { first: 1, price: 0, opaque: {} });'
      + ' return result; }', { repeat: true }), /nested projection.*\\[price\\] 1 on the first run.*2 on the second/);
    for (const ownKeys of ['["0", "length"]', '["0", "1", "length"]', 'null']) {
      await rejects(runRawSource('let n = 0; export function run() { const actual = new Proxy([++n, 0], {'
        + ' ownKeys() { const keys = ' + ownKeys + '; if (keys) return keys; throw Error("opaque keys"); },'
        + ' getOwnPropertyDescriptor(target, key) { if (key === "1") throw Error("opaque slot");'
        + ' return Reflect.getOwnPropertyDescriptor(target, key); } });'
        + ' return { checks: [{ label: "proxy slot", pass: false, actual, difference: { pair: [1, 2] } }] }; }',
        { repeat: true }), /proxy slot.*\\[0\\] 1 on the first run.*2 on the second/);
    }
    await rejects(runRawSource('let n = 0; export function run() { const expected = new Proxy({ price: ++n, opaque: 0 }, {'
      + ' getOwnPropertyDescriptor(target, key) { if (key === "opaque") throw Error("opaque field");'
      + ' return Reflect.getOwnPropertyDescriptor(target, key); } });'
      + ' return { checks: [{ label: "proxy field", pass: false, expected, difference: { pair: [1, 2] } }] }; }',
      { repeat: true }), /proxy field.*expected at \\[price\\] 1 on the first run.*2 on the second/);
    await rejects(runRawSource('export function run() { const actual = new Proxy([1, 0], {'
      + ' getOwnPropertyDescriptor(target, key) { if (key === "1") throw Error("opaque passing slot");'
      + ' return Reflect.getOwnPropertyDescriptor(target, key); } });'
      + ' return { checks: [{ label: "passing slot", pass: true, actual }] }; }',
      { repeat: true }), /opaque passing slot/);
    for (const [operand, diagnostic, before, after] of [
      ['version === 1 ? new Uint8Array([1]) : new Int8Array([1])', /Uint8Array/, /Uint8Array/, /Int8Array/],
      ['new Number(version)', /Number.*1/, /1$/, /2 on the second$/],
    ]) {
      const operandSource = 'let version = 0; export function run() { version++;'
        + ' return { checks: [{ label: "operand type", pass: false, difference: { pair: [' + operand + ', null] } }] }; }';
      const [row] = await runRawSource(operandSource);
      match(row.failure, diagnostic);
      await rejects(runRawSource(operandSource, { repeat: true }), error => {
        const [first, second] = error.message.split(' on the first run and ');
        match(first, before);
        match(second, after);
        return true;
      });
    }
    for (const [label, oobView, emptyView] of [
      ['view bounds', 'new Uint8Array(buffer, 1, 1)', 'new Uint8Array(0)'],
      ['data view bounds', 'new DataView(buffer, 1, 1)', 'new DataView(new ArrayBuffer(0))'],
    ]) {
      await rejects(runRawSource('let version = 0; export function run() { const buffer = new ArrayBuffer(2, { maxByteLength: 2 });'
        + ' const view = ' + oobView + '; buffer.resize(0);'
        + ' const operand = ++version === 1 ? view : ' + emptyView + ';'
        + ' return { checks: [{ label: ' + JSON.stringify(label) + ', pass: false, difference: { pair: [operand, null] } }] }; }',
        { repeat: true }), new RegExp(label + '.*<uninspectable>.*first run.*byteLength: 0.*second', 'u'));
    }
    await rejects(runRawSource('let version = 0; export function run() {'
      + ' const array = [, { get opaque() { throw Error("hidden"); } }]; array[1].self = array;'
      + ' Object.defineProperty(array[1], Symbol.toStringTag, { enumerable: true, get() { throw Error("hidden tag"); } });'
      + ' const actual = ++version === 1 ? { projection: new Map([["cycle", array]]) } : {};'
      + ' return { checks: [{ label: "display projection", pass: false, actual, difference: { pair: [1, 2] } }] }; }',
      { repeat: true }), error => {
      match(error.message, /display projection.*\\[\\[Map\\]\\].*<uninspectable>.*<unreadable toStringTag>.*<missing>/s);
      doesNotMatch(error.message, /Symbol\\((?:array|collection kind|unavailable snapshot|unreadable toStringTag)\\)/);
      return true;
    });
    for (const key of ['Symbol("array")', '"Symbol(collection kind)"']) {
      await rejects(runRawSource('const key = ' + key + '; let version = 0; export function run() {'
        + ' const actual = { [key]: ++version };'
        + ' return { checks: [{ label: "user path key", pass: false, actual, difference: { pair: [1, 2] } }] }; }',
        { repeat: true }), /user path key.*at \\[Symbol\\((?:array|collection kind)\\)\\] 1 on the first run/);
    }
    const viewSource = 'const bytes = new Uint8Array(3); const view = new DataView(bytes.buffer, 1, 1);'
      + ' export function run() { view.setUint8(0, view.getUint8(0) + 1);'
      + ' return { checks: [{ label: "view", pass: false, difference: { pair: [view, null] } }] }; }';
    const [view] = await runRawSource(viewSource);
    match(view.failure, /DataView.*byteOffset: 1.*byteLength: 1.*Uint8Array/);
    await rejects(runRawSource(viewSource, { repeat: true }), /view.*1 on the first run.*2 on the second/);
    const [report] = await runRawSource('export function run() { return { checks: [{ label: "report", pass: false,'
      + ' difference: { pair: [[1, 2], { get cost() { throw Error("unreadable cost"); } }] } }] }; }');
    deepEqual(report.failure, "report actual=[ 1, 2 ] expected={ cost: '<accessor>' }");
    const [pattern] = await runRawSource('export function run() { const pair = [/first/i, /second/i];'
      + ' for (const regexp of pair) Object.defineProperty(regexp, "source", { value: "metadata", enumerable: true });'
      + ' return { checks: [{ label: "pattern", pass: false, difference: { pair } }] }; }');
    match(pattern.failure, /actual=.*first.*source: 'metadata'.*expected=.*second.*source: 'metadata'/);
    await rejects(runRawSource('let version = 0; export function run() { const path = ++version === 1 ? "[field][a]" : "[field][b]";'
      + ' return { checks: [{ label: "path drift", pass: false, difference: { path, pair: [1, 2] } }] }; }',
      { repeat: true }), {
      message: "observed.mjs is not deterministic: 'path drift' reported at [field][a] on the first run and at [field][b] on the second",
    });
    await rejects(runRawSource('let version = 0; export function run() { const path = ++version === 1 ? "" : undefined;'
      + ' return { checks: [{ label: "empty path", pass: false, difference: { path, pair: [1, 2] } }] }; }',
      { repeat: true }), /empty path.*with path "" on the first run and without a path on the second/);
    // Formatting the first failure would read the tag and change the second exercise.
    deepEqual((await runRawSource(checkerImport + 'let formatted = 0; export function run() { const result = checker();'
      + ' const extra = Object.defineProperty({}, Symbol.toStringTag, { get() { formatted++; return "Tag"; } }); result.check("tag read", { extra }, {});'
      + ' result.check("before formatting", formatted, 0); return result; }', { repeat: true })).map(check => check.pass), [false, true]);
    await rejects(runRawSource(checkerImport + 'let version = 0; let touched = false; export function run() { const result = checker();'
      + ' if (touched) throw Error("observer invoked an accessor");'
      + ' const record = { get hidden() { touched = true; }, text: "x".repeat(4096) + ++version };'
      + ' record.self = record; let reads = 0;'
      + ' result.check("record", { get field() { return ++reads === 1 ? record : 7; } }, { field: null }); return result; }',
      { repeat: true }), /record.*reported.*text.*offset 4096.*1.*first run.*2.*second/);
    for (const operand of ['new Map([[1, new Set([version])]])', 'new Date(version)', 'new RegExp(String(version))',
      'version === 1 ? new TypeError("invalid") : new RangeError("invalid")']) {
      await rejects(runRawSource(checkerImport + 'let version = 0; export function run() { const result = checker(); let reads = 0;'
        + ' version++; result.check("builtin", { get field() { return ++reads === 1 ? (' + operand + ') : 7; } }, { field: null });'
        + ' return result; }', { repeat: true }), /builtin.*reported.*first run.*second/);
    }
    await rejects(runRawSource('export function run() { return { checks: [{ label: "price", pass: true,'
      + ' actual: { get cost() { throw Error("unreadable passing value"); } } }] }; }',
      { repeat: true }), /unreadable passing value/);
    await rejects(runRawSource('let runCount = 0; export function run() { const tag = String(++runCount);'
      + 'const actual = { get [Symbol.toStringTag]() { return tag; } };'
      + 'return { checks: [{ label: "tag", pass: true, actual }] }; }',
      { repeat: true }), /'tag' gave.*"1".*first run.*"2".*second/);
    deepEqual(await runRawSource('let reversed = false; export function run() { let reads = 0;'
      + 'const actual = new Proxy([0, 0], { ownKeys() { return reversed ? ["1", "0", "length"] : ["0", "1", "length"]; },'
      + 'get(target, key) { return key === "0" || key === "1" ? ++reads : Reflect.get(target, key); } });'
      + 'reversed = !reversed; return { checks: [{ label: "proxy order", pass: true, actual }] }; }',
      { repeat: true }), [{ label: 'proxy order', pass: true, failure: null }]);
    const mutating = join(scratch, 'mutating.mjs');
    await rejects(runRawSource('const check = { label: "ok", pass: true, actual: { n: 0 } };'
      + 'export function run() { check.actual.n++; return { checks: [check] }; }',
      { repeat: true, name: 'mutating.mjs' }), /not deterministic: 'ok' gave .*1.*first run.*2.*second/);
    await rejects(runRawSource('let n = 0; export function run() { return { checks: [{ label: "svg".repeat(100), pass: true,'
      + ' actual: "x".repeat(4096) + (++n === 1 ? "red" : "green") }] }; }',
      { repeat: true, name: 'mutating.mjs' }), error => {
      match(errorReason(error), /offset 4096 .*red.*first run.*offset 4096 .*green.*second/);
      return true;
    });
    for (const collection of [
      'new Set([n])',
      'new Map([["key", n]])',
      'Object.setPrototypeOf(new Set([n]), null)',
      'Object.setPrototypeOf(new Map([["key", n]]), null)',
      'new (class extends Set { *[Symbol.iterator]() {} })([n])',
      'new (class extends Map { *[Symbol.iterator]() {} })([["key", n]])',
      'new Map([[new Date(0), n], [new Date(0).toISOString(), 0]])',
      'new Set(n === 1 ? [1, 2] : [2, 1])',
      'Object.assign(new Map(), { map: n })',
      'Object.assign(new Set(), { set: n })',
      'Object.assign(new Map(), { [Symbol.for("note")]: n })',
      'Object.assign(new Set(), { [Symbol.for("note")]: n })',
      'Object.assign([], { [Symbol.for("note")]: n })',
      '({ [Symbol.for("note")]: n })',
    ]) {
      await rejects(runRawSource('let n = 0; export function run() { n++; return { checks: [{ label: "collection", pass: true, actual: '
        + collection + ' }] }; }', { repeat: true, name: 'mutating.mjs' }), /collection.*1.*first run.*2.*second/);
    }
    await rejects(runRawSource('let n = 0; export function run() { const actual = ++n === 1 ? new Set([1])'
      + ' : { entries: [1], properties: {} }; return { checks: [{ label: "brand", pass: true, actual }] }; }',
      { repeat: true, name: 'mutating.mjs' }), /not deterministic: 'brand' gave/);
    deepEqual(await runRawSource('const actual = { toJSON() { if (this !== actual) throw Error("projected twice"); return this; } };'
      + ' export function run() { return { checks: [{ label: "projection", pass: true, actual }] }; }',
      { repeat: true, name: 'mutating.mjs' }), [{ label: 'projection', pass: true, failure: null }]);
    const graphFixture = 'let n = 0; export function run() { let node = { value: LEAF };'
      + ' for (let i = 0; i < 28; i++) node = { left: node, right: node };'
      + ' return { checks: [{ label: "graph", pass: true, expected: node }] }; }';
    await writeFile(mutating, graphFixture.replace('LEAF', '1'));
    deepEqual(await rawChecks(mutating, { repeat: true, timeout: 5000 }), [{ label: 'graph', pass: true, failure: null }]);
    await writeFile(mutating, graphFixture.replace('LEAF', '++n'));
    await rejects(rawChecks(mutating, { repeat: true, timeout: 5000 }), /'graph' expected .*1 on the first run and .*2 on the second/);
    const projectedFixture = graphFixture.replace('node = { left: node, right: node }',
      'node = { next: node, toJSON() { return { left: this.next, right: this.next }; } }');
    await writeFile(mutating, projectedFixture.replace('LEAF', '1'));
    deepEqual(await rawChecks(mutating, { repeat: true, timeout: 5000 }), [{ label: 'graph', pass: true, failure: null }]);
    await writeFile(mutating, projectedFixture.replace('LEAF', '++n'));
    await rejects(rawChecks(mutating, { repeat: true, timeout: 5000 }), /'graph' expected .*1 on the first run and .*2 on the second/);
    const changedKey = graphFixture.replace('LEAF', '1').replace('expected: node', 'expected: { node, [++n === 1 ? "before" : "after"]: 0 }');
    await writeFile(mutating, changedKey);
    await rejects(rawChecks(mutating, { repeat: true, timeout: 5000 }), /expected at \\[before\\] 0 on the first run and at \\[before\\] <missing>/);
    await rejects(runRawSource('let pass = false; export function run() { pass = !pass; return { checks: [{ label: "ok", pass, actual: 1 }] }; }',
      { repeat: true, name: 'mutating.mjs' }), /pass changed from true to false/);
    await rejects(runRawSource('let n = 0; export function run() { return { checks: [{ label: "row", actual: 0, expected: ++n, pass: false }] }; }',
      { repeat: true, name: 'mutating.mjs' }), /'row' expected 1 on the first run and 2 on the second/);
    await writeFile(stalled, 'export function run() { for (;;) {} }');
    await rejects(rawChecks(stalled, { timeout: 500 }), /stalled\\.mjs run\\(\\) did not finish within 500ms/);
    const twice = join(scratch, 'twice.mjs');
    await writeFile(twice, 'export async function run() { await new Promise(resolve => setTimeout(resolve, 400));'
      + 'return { checks: [{ label: "ok", pass: true }] }; }');
    deepEqual(await rawChecks(twice, { repeat: true, timeout: 700 }), [{ label: 'ok', pass: true, failure: null }]);
    const blocked = join(scratch, 'blocked.mjs');
    const nested = join(scratch, 'nested.cjs');
    // The socket closes on process exit. If the test dies, the peer disconnects and the helper exits.
    await writeFile(nested, 'const socket = require("node:net").connect(Number(process.argv[2]), "127.0.0.1",'
      + ' () => process.send("ready")); socket.on("close", () => process.exit());');
    const server = createServer();
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      for (const [body, problem, detached] of [
        ['Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);', /did not finish within 500ms/, true],
        ['process.exit(23);', /exited with code 23 without a result/, process.platform === 'win32'],
        ['return "done";', null, true],
      ]) {
        const launch = 'import { fork } from "node:child_process"; import { once } from "node:events";'
          + 'const child = fork(' + JSON.stringify(nested) + ', [' + JSON.stringify(String(server.address().port)) + '],'
          + ' { execArgv: [], detached: ' + detached + ' }); await once(child, "message");';
        await writeFile(blocked, launch + 'export function run() { ' + body + ' }');
        let peer;
        const connected = once(server, 'connection').then(([socket]) => {
          peer = socket;
          // Forced process termination may reset the socket on Windows. Its close is the observation.
          socket.on('error', () => {});
          return { closed: new Promise(resolve => socket.once('close', resolve)) };
        });
        try {
          const result = runWithDeadline(pathToFileURL(blocked).href, 'run', [], { ms: 500, what: 'nested command' });
          if (problem) await rejects(result, problem);
          else deepEqual(await result, 'done');
          const connection = await waitWithin(connected, 5000);
          if (!connection) throw new Error('nested process did not connect');
          if (await waitWithin(connection.closed, 5000) === null) throw new Error('nested process survived: ' + body);
        } finally {
          peer?.destroy();
        }
      }
    } finally {
      server.close();
    }
    const preload = join(scratch, 'cleanup-failure.mjs');
    await writeFile(preload, 'import { setTimeout } from "node:timers/promises";'
      + 'process.send("starting"); await setTimeout(500);');
    const earlyDisconnect = fork(new URL(${ JSON.stringify(new URL('./deadline-child.mjs', import.meta.url).href) }), {
      execArgv: ['--import', pathToFileURL(preload).href],
    });
    const earlyExit = once(earlyDisconnect, 'exit');
    try {
      const [message] = await once(earlyDisconnect, 'message', { signal: AbortSignal.timeout(5000) });
      deepEqual(message, 'starting');
      earlyDisconnect.disconnect();
      deepEqual(await waitWithin(earlyExit, CHILD_STOP_TIMEOUT_MS + 500), [0, null]);
    } finally {
      if (earlyDisconnect.exitCode === null && earlyDisconnect.signalCode === null) earlyDisconnect.kill('SIGKILL');
      await earlyExit;
    }
    await writeFile(preload, 'import childProcess from "node:child_process"; import { syncBuiltinESMExports } from "node:module";'
      + 'childProcess.execFile = (...args) => args.at(-1)(new Error("process lookup failed")); syncBuiltinESMExports();');
    const options = process.env.NODE_OPTIONS;
    try {
      process.env.NODE_OPTIONS = ((options || '') + ' --import=' + pathToFileURL(preload).href).trim();
      await rejects(rawChecks(progress), /could not stop the exercise process tree for progress.mjs/);
      await writeFile(preload, 'import cp from "node:child_process"; import { syncBuiltinESMExports } from "node:module";'
        + 'const fork = cp.fork; cp.fork = (file, opts) => fork(file, { ...opts, execPath: process.execPath + ".missing" });'
        + 'syncBuiltinESMExports();');
      await rejects(rawChecks(progress), { name: 'Error', code: 'ENOENT', syscall: /^spawn / });
      const spawnFailure = await strippedLeg('', 'spawn failure', []);
      match(spawnFailure.reason, /ENOENT/);
      deepEqual(strippedFails(spawnFailure, 'pre'), true);
      const stoppedBranch = join(scratch, 'stopped-branch');
      await writeFile(preload, 'import cp from "node:child_process"; import { EventEmitter } from "node:events";'
        + 'import { writeFileSync } from "node:fs"; import { syncBuiltinESMExports } from "node:module";'
        + 'Object.defineProperty(process, "platform", { value: "win32" });'
        + 'const child = Object.assign(new EventEmitter(), { pid: 100, connected: false, exitCode: 23, signalCode: null });'
        + 'cp.fork = () => { setImmediate(() => child.emit("exit", 23, null)); return child; };'
        + 'let cleanupSignal;'
        + 'cp.execFile = (file, args, options, callback) => {'
        + 'if (file === "powershell.exe") cleanupSignal = options.signal;'
        + 'else if (options.signal !== cleanupSignal) throw Error("cleanup commands changed the signal");'
        + 'if (file === "powershell.exe") { const now = Date.now() + 1000;'
        + 'const rows = [[100, 99, now - 100000], [100, 101, now], [101, 102, now + 10], [101, 103, now - 1],'
        + '[1, 100, now + 200], [100, 104, now + 210]];'
        + 'callback(null, { stdout: rows.map(row => row.join(" ")).join("\\\\r\\\\n") }); }'
        + 'else if (args[1] === "101") callback(new Error("branch already exited"));'
        + 'else if (args[1] === "102") { writeFileSync(' + JSON.stringify(stoppedBranch) + ', "stopped"); callback(null); }'
        + 'else callback(new Error("unexpected process")); };'
        + 'process.kill = pid => { if (pid === 101) throw Object.assign(new Error("branch already exited"), { code: "ESRCH" }); };'
        + 'syncBuiltinESMExports();');
      await rejects(rawChecks(progress), /exited with code 23 without a result/);
      deepEqual(await readFile(stoppedBranch, 'utf8'), 'stopped');
    } finally {
      if (options === undefined) delete process.env.NODE_OPTIONS;
      else process.env.NODE_OPTIONS = options;
    }
  } finally {
    try {
      await rm(scratch, { recursive: true, force: true });
    } catch (error) {
      console.warn('could not remove ' + scratch + ': ' + error.message);
    }
  }

  const expected = ['ok'];
  const run = (code, timeout) => strippedLeg(code, 'probe', expected, timeout);
  const expired = /probe in the stripped realm did not finish within 500ms/;
  const timeout = await run('for (;;) {}', 500);
  match(timeout.reason, expired);
  deepEqual(strippedFails(timeout, 'pre'), true);
  const startupOptions = process.env.NODE_OPTIONS;
  try {
    process.env.NODE_OPTIONS = (startupOptions || '') + ' --import="data:text/javascript,await new Promise(r=>setTimeout(r,750))"';
    const afterStartup = await run('this.E2E={run:function(){Array.from([]);}}', 500);
    match(afterStartup.reason, /Array.from is not a function/);
  } finally {
    if (startupOptions === undefined) delete process.env.NODE_OPTIONS;
    else process.env.NODE_OPTIONS = startupOptions;
  }
  const helperError = await run('this.E2E = {run: function () { Array.from([]); }}');
  match(helperError.reason, /Array.from is not a function/);
  deepEqual(strippedFails(helperError, 'pre'), false);
  deepEqual(strippedFails(helperError, 'post'), true);
  match((await run('this.E2E = {run: function () { for (;;) {} }}', 500)).reason, expired);
  const unsettled = 'this.E2E = {run: function () { return {then: function () {}}; }}';
  match((await run(unsettled, 500)).reason, expired);
  const valid = 'this.E2E = {run: function () { return {then: function (resolve) {'
    + 'setInterval(function () {}, 60000); setTimeout(function () { resolve({checks:[{label:"ok",pass:true}]}); }, 0);'
    + '}}; }}';
  deepEqual(await run(valid), { ok: true, count: 1 });
  const missingQueueMicrotask = 'this.E2E={run:function(){queueMicrotask(function(){});'
    + 'return {checks:[{label:"ok",pass:true}]};}}';
  await rejects(runStripped(missingQueueMicrotask, 'probe', expected), { name: 'ReferenceError', message: /queueMicrotask is not defined/ });
  match((await run(missingQueueMicrotask)).reason, /queueMicrotask is not defined/);
  const late = 'this.E2E={run:function(){function later(n){'
    + 'if(n)setTimeout(function(){later(n-1);},0);else setInterval(function(){},60000);'
    + '}later(3);return {checks:[{label:"ok",pass:true}]};}}';
  deepEqual(await run(late), { ok: true, count: 1 });
  const callbackError = 'this.E2E={run:function(){setTimeout(function(){setTimeout(function(){setTimeout(function(){'
    + 'setTimeout(function(){setTimeout(function(){Promise.resolve();},0);},0);},0);},0);},0);'
    + 'return {checks:[{label:"ok",pass:true}]};}}';
  match((await run(callbackError)).reason, /Promise is not defined/);
  const fifthTurnRejection = 'this.E2E={run:function(){setTimeout(function(){setTimeout(function(){setTimeout(function(){'
    + 'setTimeout(function(){setTimeout(function(){onunhandledrejection({reason:new Error("queued pure rejection")});'
    + '},0);},0);},0);},0);},0);return {checks:[{label:"ok",pass:true}]};}}';
  match((await run(fifthTurnRejection)).reason, /unhandled rejection - queued pure rejection/);
  const timerError = 'this.E2E={run:function(){setTimeout(function(){throw Error("queued timer")},0);'
    + 'return {checks:[{label:"ok",pass:true}]};}}';
  match((await run(timerError)).reason, /queued timer/);
  await rejects(preflight(timerError, 'timer'), /queued timer/);
  const latePromise = 'this.E2E={run:function(){'
    + '(async function () { for (var i = 0; i < 25; i++) await 0; setInterval(function () {}, 60000); })();'
    + 'return {checks:[{label:"ok",pass:true}]};}}';
  deepEqual(await run(latePromise), { ok: true, count: 1 });
  const stalledMicrotask = 'this.E2E={run:function(){return {then:function(){for (;;) {}}};}}';
  match((await run(stalledMicrotask, 500)).reason, expired);
  // A raw Promise read would succeed in the pre-flight, but the stripped realm removes it.
  for (const schedule of ['setTimeout', 'setInterval']) {
    const broken = 'this.E2E={run:function(){return {then:function(){'
      + schedule + '(function(){Promise.resolve();},0);'
      + '}};}}';
    match((await run(broken)).reason, /Promise is not defined/);
    const stalled = 'this.E2E={run:function(){return {then:function(){'
      + schedule + '(function(){for (;;) {}},0);'
      + '}};}}';
    match((await run(stalled, 500)).reason, expired);
  }
  const truncated = 'this.E2E={run:function(){return {checks:[]};}}';
  const loss = await run(truncated);
  match(loss.reason, /expected "ok" from the raw exercise, got no check/);
  deepEqual(loss.checksFailed, true);
  const malformed = 'this.E2E={run:function(){return {checks:[{label:"ok",pass:"false"}]};}}';
  const bad = await run(malformed);
  match(bad.reason, /malformed check at index 0/);
  deepEqual(bad.checksFailed, true);
  deepEqual(await run(valid), { ok: true, count: 1 });
`;
const windowsCleanupProbe = `
  import { rejects, strictEqual } from 'node:assert/strict';
  import childProcess from 'node:child_process';
  import { syncBuiltinESMExports } from 'node:module';
  const helpers = [];
  const originalExecFile = childProcess.execFile;
  childProcess.execFile = (file, args, options, callback) => {
    strictEqual(options.signal instanceof AbortSignal, true, file + ' must have a cleanup deadline');
    // Keep a real command and its pipes open until execFile aborts it.
    const child = originalExecFile(process.execPath, ['-e', 'setTimeout(() => {}, 35000);'], options, callback);
    // Wait for close even though execFile reports the abort as an error first.
    const closed = new Promise(resolve => child.once('close', (...status) => resolve(status)));
    helpers.push({ child, closed });
    return child;
  };
  syncBuiltinESMExports();
  Object.defineProperty(process, 'platform', { value: 'win32' });
  const { stopProcessTree } = await import(${ JSON.stringify(new URL('./process-tree.mjs', import.meta.url).href) });
  try {
    await Promise.all([true, false].map(running =>
      rejects(stopProcessTree(process.pid, Date.now(), running), { code: 'ABORT_ERR' })));
    strictEqual(helpers.length, 2);
    for (const { closed } of helpers) {
      const [code, signal] = await closed;
      strictEqual(code === 0 && signal === null, false, 'the stalled command must be terminated');
    }
  } finally {
    for (const { child, closed } of helpers) {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
      await closed;
    }
  }
`;
// Keep the probe source out of the command line, which is limited to 32,767 characters on Windows.
const probeDir = await mkdtemp(join(tmpdir(), 'core-js-e2e-probe-'));
try {
  const probeFile = join(probeDir, 'probe.mjs');
  await writeFile(probeFile, probe);
  await promisify(execFile)(process.execPath, [probeFile, probeDir], { timeout: 90_000 + 2 * CHILD_STOP_TIMEOUT_MS });
  const windowsCleanupFile = join(probeDir, 'windows-cleanup.mjs');
  await writeFile(windowsCleanupFile, windowsCleanupProbe);
  await promisify(execFile)(process.execPath, [windowsCleanupFile], { timeout: 45_000 });
} finally {
  try {
    await rm(probeDir, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ probeDir }: ${ error.message }`);
  }
}
