import { deepEqual, rejects, strictEqual, throws } from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, isAbsolute, join, parse, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify, stripVTControlCharacters } from 'node:util';
import { runInNewContext } from 'node:vm';
import definitions from '@core-js/compat/built-in-definitions' with { type: 'json' };
import { parse as parseJS } from 'acorn';
import { assertES5 } from '../../scripts/assert-es5.mjs';
import { closeRollupBundle, makeStrictWarn } from '../transpiler-integration/warning-policy.mjs';
import { allCells, RUN_TIMEOUT_MS } from './cells.mjs';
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

// --- the comparison the exercises share ---
const sparse = [];
sparse.length = 2;
for (const [first, second, equal] of [
  [1, 1, true],
  [NaN, NaN, true],
  [0, -0, true],
  [1, '1', false],
  [null, undefined, false],
  [null, {}, false],
  [[1, [2, { a: 3 }]], [1, [2, { a: 3 }]], true],
  [[1, [2, { a: 3 }]], [1, [2, { a: 4 }]], false],
  [[1, 2], [1, 2, 3], false],
  [[1, 2], { 0: 1, 1: 2 }, false],
  [{ x: 1, y: 2 }, { y: 2, x: 1 }, true],
  [{ x: 1 }, { x: 1, y: undefined }, false],
  [{ x: undefined }, { y: undefined }, false],
  [{ x: 1 }, Object.defineProperty({ y: 2 }, 'x', { value: 1 }), false],
  [sparse, [undefined, undefined], false],
  [sparse, sparse.slice(), true],
  [new Date(0), new Date(0), true],
  [new Date(0), new Date(1), false],
  [new Date(0), '1970-01-01T00:00:00.000Z', true],
  [Object.create(null), {}, true],
]) {
  strictEqual(exerciseEqual(first, second), equal, `${ renderValue(first) } vs ${ renderValue(second) }`);
  strictEqual(exerciseEqual(second, first), equal, `${ renderValue(second) } vs ${ renderValue(first) }`);
}
const report = checker();
report.check('same', { list: [1] }, { list: [1] });
report.check('other', { list: [1] }, { list: [2] });
deepEqual(report.checks, [
  { label: 'same', actual: { list: [1] }, expected: { list: [1] }, pass: true, difference: null },
  { label: 'other', actual: { list: [1] }, expected: { list: [2] }, pass: false, difference: { path: '[list][0]', actual: 1, expected: 2 } },
]);
throws(() => report.check('same', 1, 1), /duplicate check label 'same'/u);

// --- what a failure says ---
strictEqual(checkFailureLine(report.checks[1]), 'other actual=at [list][0] 1 expected=at [list][0] 2');
const issues = [{ code: 'invalid_type', message: 'Expected a number' }];
strictEqual(errorReason(new Error(JSON.stringify(issues, null, 2))).includes('Expected a number'), true);
strictEqual(errorReason('plain'), 'plain');
strictEqual(errorReason({ get message() { throw new Error('no message'); } }), 'failed without a message');
const indices = Array.from({ length: 150 }, (_, i) => i);
report.check('geometry', [indices], [indices.with(149, -1)]);
const mismatch = checkFailureLine(report.checks[2]);
strictEqual(mismatch, 'geometry actual=at [0][149] 149 expected=at [0][149] -1');
strictEqual(errorReason(new Error(`raw exercise failed - ${ mismatch }`)), `raw exercise failed - ${ mismatch }`);
// the place is the one the comparison stopped at, whatever the prototypes on the way to it
function bare(value) {
  return Object.assign(Object.create(null), value);
}
report.check('books', bare({ all: [bare({ title: 'Alpha' })], long: [bare({ title: 'Beta' })] }), { all: [{ title: 'Alpha' }], long: [{ title: 'WRONG' }] });
strictEqual(checkFailureLine(report.checks[3]), 'books actual=at [long][0][title] "Beta" expected=at [long][0][title] "WRONG"');
// a difference of shape is named by its place too, not by the two whole values
const wide = Array(128).fill('long common prefix');
report.check('length', wide, [...wide, 'tail']);
strictEqual(checkFailureLine(report.checks[4]), 'length actual=at [length] 128 expected=at [length] 129');
report.check('lost', { list: [{ x: 1 }] }, { list: [{ x: 1, y: 2 }] });
strictEqual(checkFailureLine(report.checks[5]), 'lost actual=at [list][0][y] <missing> expected=at [list][0][y] 2');
report.check('extra', { list: [{ x: 1, y: undefined }] }, { list: [{ x: 1 }] });
strictEqual(checkFailureLine(report.checks[6]), 'extra actual=at [list][0][y] undefined expected=at [list][0][y] <missing>');
// the shape is compared before the values, so a key one side lacks is found without walking into them
const ring = {};
ring.self = ring;
const wider = { extra: 1 };
wider.self = wider;
report.check('cycle', ring, wider);
strictEqual(checkFailureLine(report.checks[7]), 'cycle actual=at [extra] <missing> expected=at [extra] 1');
// two cyclic values of one shape are outside the contract: the comparison overflows the stack and throws
const twin = {};
twin.self = twin;
throws(() => report.check('twin cycle', ring, twin), RangeError);
strictEqual(renderValue(undefined) === renderValue('undefined'), false);
strictEqual(renderValue(sparse) === renderValue([undefined, undefined]), false);
const longString = '\n'.repeat(4096);
strictEqual(renderValue(longString), `${ JSON.stringify(longString).slice(0, 2045) }...`);
for (const suffix of ['green', '']) {
  const failure = checkFailureLine({ label: 'svg', actual: `${ longString }red`, expected: longString + suffix });
  const tail = longString.slice(-24);
  strictEqual(failure, `svg actual=at offset 4096 ${ JSON.stringify(`${ tail }red`) } expected=at offset 4096 ${ JSON.stringify(tail + suffix) }`);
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

// --- the page programs ---
const browserPrograms = (await Promise.all(['trap.js', 'shared.js']
  .map(name => readFile(join(HERE, 'harness', name), 'utf8')))).join('\n');
const valid = [{ label: 'working', pass: true }];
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
E2E.run = null;
await rejects(browserRun, /did not expose E2E\.run/u);
E2E.run = () => ({ checks: valid });
deepEqual(structuredClone(await browserRun()), valid);
E2E.run = async () => ({ checks: valid });
deepEqual(structuredClone(await browserRun()), valid);
E2E.run = () => Promise.reject(new Error('async boom'));
await rejects(browserRun, /async boom/u);
E2E.run = () => { throw new Error('sync boom'); };
await rejects(browserRun, /sync boom/u);
// a failing check hands its two sides over as text
E2E.run = () => ({ checks: [{ label: 'red', pass: false, actual: { list: [1] }, expected: undefined }] });
deepEqual(structuredClone(window.e2eCheckResult((await browserRun())[0])), {
  result: false,
  actual: '{"list":[1]}',
  expected: 'undefined',
  message: 'red',
});
// and the checker's own row names the place, with the values JSON cannot spell kept apart
E2E.run = () => {
  const located = checker();
  located.check('deep', { list: [1, undefined] }, { list: [1, null] });
  located.check('number', [NaN], [null]);
  located.check('text', ['undefined'], [undefined]);
  located.check('lost', { field: undefined }, {});
  located.check('gained', {}, { field: undefined });
  return located;
};
deepEqual(structuredClone((await browserRun()).map(row => window.e2eCheckResult(row))), [
  { result: false, actual: 'undefined', expected: 'null', message: 'deep at [list][1]' },
  { result: false, actual: 'NaN', expected: 'null', message: 'number at [0]' },
  { result: false, actual: '"undefined"', expected: 'undefined', message: 'text at [0]' },
  { result: false, actual: 'undefined', expected: '<missing>', message: 'lost at [field]' },
  { result: false, actual: '<missing>', expected: 'undefined', message: 'gained at [field]' },
]);
strictEqual(window.e2eReason({ message: 'boom' }), 'boom');
strictEqual(window.e2eReason('direct'), 'direct');
strictEqual(window.e2eReason(''), 'failed without a message');
strictEqual(window.e2eReason({ get message() { throw new Error('no message'); } }), 'failed without a message');

// nothing a bundle replaces may reach the verdict
const protectedWindow = { addEventListener() { /* unused */ } };
const protectedExercise = { run: () => ({ checks: [{ label: 'red', pass: false, actual: [1], expected: [2] }] }) };
runInNewContext(`${ browserPrograms }
var OriginalError = Error;
Array.isArray = JSON.stringify = Function.prototype.bind = function () { throw new OriginalError('bundle replaced a method'); };
Error = String = setTimeout = function () { throw new OriginalError('bundle replaced a global'); };`, {
  window: protectedWindow,
  E2E: protectedExercise,
  setTimeout,
});
const [protectedRow] = await new Promise((resolve, reject) => protectedWindow.e2eRun(resolve, reject));
deepEqual({ ...protectedRow }, { label: 'red', pass: false, path: '', actual: '[1]', expected: '[2]' });
strictEqual(protectedWindow.e2eReason({ message: 'boom' }), 'boom');

// an error nothing awaited outranks what the exercise reported
E2E.run = () => ({ checks: valid });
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

// Run the child probe under bare node, so lingering handles and missing zx globals stay isolated.
// The temp directory is owned here, so an outer timeout still removes it in finally.
const probeDir = await mkdtemp(join(tmpdir(), 'core-js-e2e-probe-'));
try {
  await promisify(execFile)(process.execPath, [fileURLToPath(new URL('./suite-probe.mjs', import.meta.url)), probeDir], { timeout: 120_000 });
} finally {
  try {
    await rm(probeDir, { recursive: true, force: true });
  } catch (error) {
    console.warn(`could not remove ${ probeDir }: ${ error.message }`);
  }
}
