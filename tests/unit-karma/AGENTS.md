# Karma unit tests

Follow the [bundle prerequisites](../AGENTS.md#before-running) and run `npm run test-unit-karma`.

- `runner.mjs` installs the Playwright browsers and runs three separate combinations. The global suite uses the regular and minified library bundles in separate runs. The pure suite runs alone.
- `karma.conf.js` includes Chromium, Firefox, WebKit and PhantomJS. Check `IE_BIN`, `LADYBIRD_BIN` and executable discovery when comparing machines. CI provides IE11.
- Keep `qunit-errors.js` compatible with the ES3 test hosts. The Node runner and configuration use the tooling baseline.
