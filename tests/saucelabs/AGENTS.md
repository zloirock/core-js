# Sauce Labs

The [Pages workflow](../../.github/workflows/pages-and-sauce.yml) serves its commit's global and pure QUnit pages through Sauce Connect. Keep browser checks enabled for pushes to other branches. Update the [manual instructions](../../CONTRIBUTING.md#testing) with CLI changes.

## Tests

- Put polyfill regressions in `tests/unit-global/` and `tests/unit-pure/` as appropriate.
- Extend the matching runner tests under `tests/` here. Register new files in `tests.mjs`. `tests/pages.mjs` covers the workflow. Run `npm run test-saucelabs-runner` without a Sauce session.
- Mock Sauce requests, keep `pollInterval` short and isolate abort tests in child processes. A stalled runner must never outlive its mock and contact Sauce.

## Browser matrix

- Keep coverage for older engines including IE10. Before replacing a version in `platforms.mjs`, check the workaround or boundary in `packages/core-js/`, `tests/compat/tests.js` and `packages/core-js-compat/src/data.mjs`. Check the WebDriver dialect and Selenium version before dropping a browser that fails to start.
- `--all` selects one configuration per browser version independently of catalog order. Retain available CI versions. Verify duplicate engines against real session user agents before changing `repeated` in `all-platforms.mjs`.
- Respect the account limit and host pools. An iOS simulator uses its host Mac's pool. Queue time counts toward the creation timeout.

## Runner

- Use the Node tooling baseline for the runner. Keep the page reporter and scripts passed to `session.execute` compatible with the oldest browsers. Preserve both JSON Wire and W3C in `webdriver.mjs`.
- Register pages in `unit.mjs`. Load `qunit-results.js` after QUnit and allow late global errors after `QUnit.done`.
- Wait one polling interval after navigation. Extra commands can stall iOS simulators and interrupt Firefox 48-50 timers. For hangs, inspect command timings in the session's `log.json` before retrying.
- Resume at the first unfinished page and retain completed results, including failures. Fail a page for a missing reporter or zero assertions. Within a session, repeat only the navigation to its first page, once, and only if every poll showed `about:blank`.
- With a full SHA, check `commit.txt` before and after the run. A bundle from another commit stops the run. CI requires matching `commit.txt` and fails a finished page with missing or extra bundle markers while retaining its QUnit results. On public Pages, stale `commit.txt` or missing markers warrant a warning because redeployment can overlap a run.
- On abort, stop scheduling, await in-flight creation and close all known sessions. Keep IDs in `SAUCE_SESSIONS_FILE` until closure is confirmed. CI cleanup kills the surviving runner before closing sessions. The cleanup runs `close-sessions.mjs` under a bare `node`, so that script and `webdriver.mjs` stay zx-free.
