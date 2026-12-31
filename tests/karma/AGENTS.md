# Karma browser runners

Use the Node tooling baseline and the [suite commands](../AGENTS.md). The unit, usage-pure and library runners share `karma.conf.js` and `helpers.mjs`.

- Keep the browser matrix and launch behavior consistent across suites. CI requires IE11 (`IE_NFM`). Local runs use `IE_BIN` or look for `iexplore.exe` on `PATH`. Check `LADYBIRD_BIN` and local detection before assuming the same matrix.
- Distinguish a browser launch failure from a failed assertion. Keep launcher retries separate from suite verdicts. Check `playwright-launcher.js` and `helpers.mjs` when changing recovery. The launcher tests live in `launcher-retry.mjs`.
- Match the bundle lists to the root npm scripts. See [usage-pure](../e2e-usage-pure/AGENTS.md) for phase coverage and [library tests](../e2e-libs/AGENTS.md) for manifest reuse and frame isolation.
