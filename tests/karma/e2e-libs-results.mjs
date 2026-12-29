import { hasExpectedFailure, isExpectedFailure } from './e2e-libs-diagnostics.mjs';

export function selectRunnableCells(cells, libFilter) {
  const runnable = cells.filter(cell => !cell.error && (libFilter === undefined || cell.lib === libFilter));
  if (!runnable.length) throw new Error(`no e2e-libs pages to run${ libFilter ? ` for '${ libFilter }'` : '' }`);
  return runnable;
}

function resultStatus(result) {
  if (result.success) return hasExpectedFailure(result) ? 'stale-diagnostic' : 'passed';
  return isExpectedFailure(result) ? 'diagnostic-failed' : 'failed';
}

export function hasUnexpectedBrowserFailure({ results, errors, early }) {
  if (early?.length) return true;
  // Karma emits browser_error for both script errors and disconnects (lib/browser.js).
  return errors.some(({ error }) => !error.startsWith('Disconnected '))
    || results.some(result => {
      if (result.skipped || typeof result.success !== 'boolean') return true;
      const status = resultStatus(result);
      return status === 'failed' || status === 'stale-diagnostic';
    });
}

export function browserOutcome(report, frames) {
  if (report.errors.length) {
    throw new Error(`the browser leg's page itself failed - ${ report.errors.map(({ browser, error }) => `${ browser }: ${ error }`).join('; ') }`);
  }
  const browsers = new Set(report.browsers);
  if (!browsers.size || browsers.size !== report.browsers.length) throw new Error('missing or ambiguous Karma browser identities');

  const outcome = new Map(frames.map(({ label }) => [label, new Map()]));
  for (const result of report.results) {
    const { browser, label, success, skipped } = result;
    if (!browsers.has(browser)) throw new Error(`unexpected browser ${ browser }`);
    const perBrowser = outcome.get(label);
    if (!perBrowser) throw new Error(`${ browser } reported on '${ label }', which no frame of this run is`);
    if (perBrowser.has(browser)) throw new Error(`${ browser } reported on '${ label }' twice`);
    if (skipped || typeof success !== 'boolean') throw new Error(`${ browser } skipped or omitted the verdict for '${ label }'`);
    perBrowser.set(browser, resultStatus(result));
  }
  for (const [label, outcomes] of outcome) {
    for (const browser of browsers) {
      if (!outcomes.has(browser)) throw new Error(`${ browser } did not report on '${ label }'`);
    }
  }
  return outcome;
}
