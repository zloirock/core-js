# Sauce Labs

The [Pages workflow](../../.github/workflows/pages-and-sauce.yml) runs the global and pure QUnit pages on browsers outside the Karma matrix. It serves the triggering commit's build through Sauce Connect. A push to another branch must leave that browser check enabled. Update the [manual GitHub Pages instructions](../../CONTRIBUTING.md#testing) when changing the CLI.

## Tests

- Put polyfill regressions in the existing public API tests in `tests/unit-global` and `tests/unit-pure` as appropriate.
- Extend the matching runner test under `tests/saucelabs/tests` (`pages.mjs` covers the Pages workflow). Register new test files in `tests/saucelabs/tests.mjs`. Ask before adding coverage outside these suites. Run `npm run test-saucelabs-runner` from the repository root.
- Mock Sauce requests and use a short `pollInterval`. Keep abort tests in child processes so a stalled runner cannot outlive its mock and contact Sauce Labs.

## Browser matrix

- Nothing below the supported baseline is run: no Internet Explorer before 11, no Firefox before 15.
- Before replacing a CI version in `platforms.mjs`, check which workaround or compatibility boundary it covers in `packages/core-js`, `tests/compat/tests.js` and `packages/core-js-compat/src/data.mjs`. If a session fails to start, check the WebDriver dialect and Selenium version before dropping the browser.
- `--all` selects one configuration per browser version from the Sauce catalog. Keep selection independent of catalog order and retain the available CI versions. Verify duplicate engines against `navigator.userAgent` from real sessions before changing `repeated` in `all-platforms.mjs`.
- Respect both the total session limit and each platform's pool. Queue time counts toward the session creation timeout. An iOS simulator uses its host Mac's pool.

## Runner

- Use the repository's Node.js tooling baseline for the runner. Keep the page reporter and scripts passed to `session.execute` compatible with the oldest matrix browsers. `webdriver.mjs` must support both JSON Wire and W3C.
- Register browser pages in `unit.mjs` and load `qunit-results.js` after QUnit. The reporter waits after `QUnit.done` because QUnit 1 can report a late global error.
- Wait one polling interval after navigation. Extra WebDriver commands can interrupt QUnit timers in Firefox 48-50 and stall iOS simulators. For a hang, inspect command timings in the linked session's `log.json` before rerunning it.
- Preserve completed page results across retries, including failures. Resume at the first unfinished page. A missing reporter or a completed run with zero assertions fails the page.
- With a full SHA, check `commit.txt` before and after the run. A bundle from another commit stops the run. In CI, `commit.txt` must match, and a finished page with missing or extra bundle markers fails with its QUnit results. Public Pages can be redeployed mid-run, so a stale `commit.txt` or missing markers there produce a warning.
- On abort, stop scheduling work, wait for in-flight session creation and close all known sessions. Keep IDs in `SAUCE_SESSIONS_FILE` until closure is confirmed. CI cleanup kills the surviving runner before closing its sessions so it cannot open replacements. The cleanup runs `close-sessions.mjs` under a bare `node`, so that script and `webdriver.mjs` stay zx-free.
