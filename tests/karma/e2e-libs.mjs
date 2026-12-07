// The browser leg of `tests/e2e-libs`: every page `runtime.mjs` already built and gated, run in ONE
// karma session, each cell's `frame.html` in an iframe of its own - one bundle per REALM, or one
// cell's injection masks another cell's miss. Two isolation controls run first and prove that holds;
// red there voids the run. A session's exit code cannot say which cell failed, so the verdict per cell
// and browser comes from the file `e2e-libs.conf.js`'s reporter writes, and a cell some browser never
// reported on is red rather than silently green.
//
// Usage:  npm run test-e2e-libs-karma-run [libFilter]
import * as manifest from '../e2e-libs/manifest.mjs';
import { unknownExpectedFailures } from './e2e-libs-diagnostics.mjs';
import { browserOutcome, hasUnexpectedBrowserFailure, selectRunnableCells } from './e2e-libs-results.mjs';
import { RUN_TIMEOUT_MS } from '../e2e-libs/cells.mjs';
import { ARTIFACTS } from '../e2e-libs/paths.mjs';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const { cyan, green, red, yellow } = chalk;
const [libFilter] = argv._.map(String);

// read through the suite's own module: what a manifest is and what a missing one means are that
// suite's questions, and a second reader here would answer them a second way
const parsed = await manifest.read();

// a cell that failed to build has no page, and its own tier has already reddened the run
const runnable = selectRunnableCells(parsed.cells, libFilter);

// A previous session's result is no longer valid once this session starts.
for (const cell of runnable) cell.karma = 'not run';
await manifest.save(parsed);

// relative to `frames.js` itself, which sits in `artifacts/` - the driver reads its own anchor from it
const CONTROLS = ['control/poison', 'control/clean'];
const frames = [
  ...CONTROLS.map(label => ({ label, frame: `../harness/${ label.replace('/', '-') }.html` })),
  ...runnable.map(cell => ({ label: cell.label, frame: `${ cell.label }/frame.html` })),
// the frame has to load its bundle before the run's own bound starts, so the driver allows for both
].map(entry => ({ ...entry, timeout: 2 * RUN_TIMEOUT_MS }));

const FRAMES = join(ARTIFACTS, 'frames.js');
const RESULTS = join(ARTIFACTS, 'browser-results.json');
await rm(RESULTS, { force: true });

if (libFilter === undefined && parsed.scope === 'all libraries') {
  const stale = unknownExpectedFailures(parsed.cells.map(cell => cell.label));
  if (stale.length) throw new Error(`stale IE11 diagnostic label(s) not in manifest: ${ stale.join(', ') }`);
}

await writeFile(FRAMES, `window.E2E_FRAMES = ${ JSON.stringify(frames, null, 1) };\n`);

// Browser installation can fail before Karma starts.
await import('./e2e-libs-tests.mjs');
const { start } = await import('./helpers.mjs');

const scope = libFilter ?? (parsed.scope === 'all libraries' ? undefined : parsed.scope);
if (scope !== undefined) echo(red(`SCOPED RUN: ${ cyan(scope) } only - not a full verification`));
echo(green(`\n${ cyan(runnable.length) } page(s) in one karma session`));

async function readReport() {
  return JSON.parse(await readFile(RESULTS));
}

async function hasTestFailure() {
  try {
    if (hasUnexpectedBrowserFailure(await readReport())) return true;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    // e2e-libs-results checkpoints synchronously before dots runs, so ENOENT means no failure was reported.
    return false;
  }
  // The next attempt must write its own report.
  await rm(RESULTS, { force: true });
  return false;
}

// The specialized Karma config exits nonzero for launch and infrastructure failures, even when
// a diagnostic cell also failed. Individual verdicts come from the reporter.
await start(['tests/e2e-libs/harness/shared', 'tests/e2e-libs/artifacts/frames', 'tests/e2e-libs/harness/qunit'], {
  config: 'e2e-libs.conf.js',
  timeout: 300_000,
  env: { E2E_LIBS_BROWSER_RESULTS: RESULTS },
  hasTestFailure,
});
const report = await readReport();
const outcome = browserOutcome(report, frames);

function browsersWith(label, status) {
  return report.browsers.filter(browser => outcome.get(label).get(browser) === status);
}

for (const label of CONTROLS) {
  const browsers = browsersWith(label, 'failed');
  if (browsers.length) {
    throw new Error(`isolation control ${ label } is red in ${ browsers.join(', ') } - the cells' frames are not realms of their own, so no verdict of this run stands`);
  }
}

const failed = [];
for (const cell of runnable) {
  const failedBrowsers = browsersWith(cell.label, 'failed');
  const stale = browsersWith(cell.label, 'stale-diagnostic');
  const diagnostic = browsersWith(cell.label, 'diagnostic-failed');
  cell.karma = failedBrowsers.length ? 'failed' : stale.length ? 'stale-diagnostic' : diagnostic.length ? 'diagnostic-failed' : 'passed';
  if (failedBrowsers.length || stale.length) failed.push(cell.label);
  // For real failures karma prints the assertion itself; for `stale-diagnostic` it prints a pass.
  if (failedBrowsers.length) echo(`FAIL ${ red(`${ cyan(cell.label) } in ${ failedBrowsers.join(', ') }`) }`);
  if (stale.length) echo(`FAIL ${ red(`stale browser diagnostic ${ cyan(cell.label) } in ${ stale.join(', ') }`) }`);
  if (diagnostic.length) echo(yellow(`  expected browser diagnostic ${ cyan(cell.label) } in ${ diagnostic.join(', ') }`));
}

// the browsers are the only tier that answers the real floor of a cell, so their verdict belongs in
// the file, not only in this log
for (const cell of parsed.cells) cell.karma ??= 'not run';
await manifest.save(parsed);

echo(failed.length
  ? red(`\nFAIL ${ cyan(failed.length) } cell(s) failed in the browsers: ${ failed.join(', ') }`)
  : green(`\nbrowser leg green - ${ cyan(runnable.length) } page(s)`));
if (failed.length) process.exitCode = 1;
