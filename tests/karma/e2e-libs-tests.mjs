import { deepEqual, throws } from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import config from './e2e-libs.conf.js';
import { unknownExpectedFailures } from './e2e-libs-diagnostics.mjs';
import { browserOutcome, hasUnexpectedBrowserFailure } from './e2e-libs-results.mjs';
import { shouldRetryKarma } from './helpers.mjs';

const frames = [{ label: 'diagnostic' }];
const chromium = { id: '1', name: 'Chromium' };
const firefox = { id: '2', name: 'Firefox' };
let report;
const Reporter = config.resultsReporter(result => { report = result; });
const beforeStart = new Reporter(() => { /* no console adapter */ });
beforeStart.onBrowserError(chromium, 'Uncaught Error: bundle');
beforeStart.onBrowserStart(chromium);
beforeStart.onBrowserError(firefox, 'Disconnected reconnect timed out');
beforeStart.onRunComplete([chromium, firefox], { exitCode: 1 });
deepEqual(hasUnexpectedBrowserFailure(report), true);

const reporter = new Reporter(() => { /* no console adapter */ });
reporter.onBrowserStart(chromium);
reporter.onSpecComplete(chromium, { description: 'diagnostic', success: false });
deepEqual(hasUnexpectedBrowserFailure(report), true);
reporter.onBrowserError(chromium, 'Disconnected');
reporter.onBrowserStart(firefox);
reporter.onSpecComplete(firefox, { description: 'diagnostic', success: false });
reporter.onBrowserStart(chromium);
reporter.onSpecComplete(chromium, { description: 'diagnostic', success: true });
reporter.onRunComplete([chromium, firefox]);

deepEqual(browserOutcome(report, frames).get('diagnostic'), new Map([['Chromium', 'passed'], ['Firefox', 'failed']]));
throws(() => browserOutcome({ ...report, results: report.results.slice(1) }, frames), /Chromium did not report/u);
throws(() => browserOutcome({ ...report, results: [{ ...report.results[0], skipped: true }, report.results[1]] }, frames), /Chromium skipped/u);
reporter.onBrowserError(chromium, 'terminal disconnect');
reporter.onRunComplete([chromium, firefox]);
throws(() => browserOutcome(report, frames), /terminal disconnect/u);

const label = 'ml-matrix/unplugin/usage-pure/pre';
const error = `${ label }: run() threw - 'WeakSet' is undefined\nExpected: true\nActual: false\n`;
const spreadCell = 'three/unplugin/usage-pure/pre';
const spreadError = `${ spreadCell }: run() threw - Invalid attempt to spread non-iterable instance.\n`
  + 'In order to be iterable, non-array objects must have a [Symbol.iterator]() method.\nExpected: true\nActual: false\n';
const ie = 'IE 11.0 (Windows 10)';
function mock(browser, log, cell = label) {
  return browserOutcome({
    browsers: [browser],
    errors: [],
    results: [{ browser, label: cell, log, success: false }],
  }, [{ label: cell }]).get(cell).get(browser);
}
deepEqual(mock(ie, [error]), 'diagnostic-failed');
deepEqual(mock(ie, [error.replace('\nExpected:', '\nAdditional failure\nExpected:')]), 'failed');
deepEqual(mock(ie, [spreadError], spreadCell), 'diagnostic-failed');
deepEqual(mock(ie, [spreadError.replace('non-array', 'other')], spreadCell), 'failed');
deepEqual(mock('Chromium', [error]), 'failed');
deepEqual(mock(ie, [error, `${ label } - acosh`]), 'failed');
deepEqual(browserOutcome({ browsers: [ie], errors: [], results: [{ browser: ie, label, success: true }] }, [{ label }]).get(label).get(ie), 'stale-diagnostic');
deepEqual(browserOutcome({ browsers: ['Chromium'], errors: [], results: [{ browser: 'Chromium', label, success: true }] }, [{ label }]).get(label).get('Chromium'), 'passed');
deepEqual(browserOutcome({ browsers: [ie], errors: [], results: [{ browser: ie, label: 'unlisted', success: true }] }, [{ label: 'unlisted' }]).get('unlisted').get(ie), 'passed');
deepEqual(unknownExpectedFailures(unknownExpectedFailures([]).filter(entry => entry !== label)), [label]);
deepEqual(unknownExpectedFailures(unknownExpectedFailures([])), []);

const disconnected = `${ ie }: Executed 222 of 222 (17 FAILED)\nFirefox DISCONNECTED`;
const diagnostic = { browser: ie, label, log: [error], success: false };
const ieBrowser = { id: 'ie', name: ie };
const onlyIE = new Reporter(() => { /* no console adapter */ });
// Deliver info immediately while Karma still buffers the corresponding result.
const karma = {
  info(data) { onlyIE.onBrowserInfo(ieBrowser, data); },
  result() { /* buffered */ },
};
const QUnit = { begin() { /* empty */ }, on() { /* empty */ } };
const source = await fs.readFile(new URL('./qunit-errors.js', import.meta.url), 'utf8');
runInNewContext(source, { window: { QUnit, __karma__: karma, E2E_FRAMES: [{ label }] } });
onlyIE.onBrowserInfo(ieBrowser, { coreJsResult: { description: 'Global failure', success: false, log: ['outside test'] } });
onlyIE.onBrowserStart(ieBrowser);
onlyIE.onRunComplete([ieBrowser], { exitCode: 1 });
deepEqual(hasUnexpectedBrowserFailure(report), true);
onlyIE.onBrowserStart(ieBrowser);
const failure = { description: label, success: false, log: [error] };
karma.result(failure);
deepEqual(hasUnexpectedBrowserFailure(report), false);
const unexpected = { ...failure, log: ['different failure'] };
karma.result(unexpected);
deepEqual(hasUnexpectedBrowserFailure(report), true);
onlyIE.onBrowserError(ieBrowser, 'Disconnected reconnect timed out');
onlyIE.onRunComplete([ieBrowser], { exitCode: 1 });
deepEqual(hasUnexpectedBrowserFailure(report), true);
onlyIE.onBrowserStart(ieBrowser);
karma.result(unexpected);
onlyIE.onSpecComplete(ieBrowser, unexpected);
onlyIE.onRunComplete([ieBrowser], { exitCode: 0 });
deepEqual(report.early, undefined);
deepEqual(browserOutcome(report, [{ label }]).get(label).get(ie), 'failed');
onlyIE.onBrowserStart(ieBrowser);
onlyIE.onSpecComplete(ieBrowser, failure);
deepEqual(hasUnexpectedBrowserFailure(report), false);
onlyIE.onSpecComplete(ieBrowser, { description: label, success: true, log: [] });
deepEqual(hasUnexpectedBrowserFailure(report), true);
onlyIE.onBrowserError(firefox, 'Disconnected reconnect timed out');
deepEqual(await shouldRetryKarma(disconnected, () => hasUnexpectedBrowserFailure(report)), false);
onlyIE.onBrowserStart(ieBrowser);
deepEqual(hasUnexpectedBrowserFailure(report), false);

const partial = { results: [diagnostic], errors: [{ browser: 'Firefox', error: 'Disconnected reconnect timed out' }] };
deepEqual(await shouldRetryKarma(disconnected, () => hasUnexpectedBrowserFailure(partial)), true);
deepEqual(await shouldRetryKarma(disconnected, () => hasUnexpectedBrowserFailure({ ...partial, results: [{ ...diagnostic, browser: 'Chromium' }] })), false);
deepEqual(await shouldRetryKarma(disconnected, () => hasUnexpectedBrowserFailure({ ...partial, results: [{ browser: ie, label, log: [error] }] })), false);
deepEqual(await shouldRetryKarma(disconnected, () => hasUnexpectedBrowserFailure({ ...partial, results: [{ ...diagnostic, skipped: true }] })), false);
deepEqual(await shouldRetryKarma(disconnected, () => hasUnexpectedBrowserFailure({
  ...partial,
  errors: [...partial.errors, { browser: 'Chromium', error: 'Uncaught ReferenceError: fixtureMissing is not defined' }],
})), false);
deepEqual(await shouldRetryKarma('Firefox DISCONNECTED'), true);
