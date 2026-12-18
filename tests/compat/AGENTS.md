# Compatibility probes

`tests.js` must parse as ES3 on every engine. A syntax error disables the entire suite. Probe modern built-ins inside the checks themselves. The [runtime](../../packages/core-js/AGENTS.md) has tighter restrictions on built-ins.

- Return a truthy value only for usable native behavior. Where an engine shipped a broken implementation, exercise the defect and link its report. An array of checks must pass in full.
- Match names to `packages/core-js-compat/src/data.mjs`. An `esnext.` alias can share an `es.` probe. Review existing exceptions in `tests/compat-data/tests-coverage.mjs` before diagnosing gaps.
- Rebuild `compat-data.js` with `npm run prepare` and check both directions with `npm run test-compat-data`. The data and mapping sources are in [core-js-compat](../../packages/core-js-compat/AGENTS.md).
- Node-side `*-adapter.mjs` scripts run under `zx`; target-engine runners and probes run without `zx`.
- For individual engines use the [runner map](../AGENTS.md#map) and [measurement instructions](../../CONTRIBUTING.md#how-to-update-core-js-compat-data). Use `index.html` in browsers. For JSON output see `npm run compat-node json`, `npm run compat-deno json`, `npm run compat-cloudflare -- json` and `npm run compat-gas -- json`. The Apps Script setup is in `gas-adapter.mjs`.
