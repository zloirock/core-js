# tests

## Target environment

Runners and fixture tools normally use Node `^22.18.0 || >=24.11.0`. Check the local guide for stricter requirements and the [root composite range](../scripts/AGENTS.md#target-environment) for full runs. Use the npm scripts below. The [zx bootstrap](../scripts/AGENTS.md#target-environment) supplies local dependencies and ambient globals.

Child processes spawned by a runner do not inherit `zx` globals: keep children that need a clean realm on plain `node` (importing `zx/globals` alone patches `process.cwd` and `process.chdir`), and when a test restarts itself under plain `node`, use `zx` only in the parent branch. When a child does need the globals, pass `--import zx/globals` - or run it through `zx/cli` if it also uses `require`, `__filename` or `__dirname`.

The code under test can have a different floor. Compat probes use ES5 syntax. QUnit sources are transpiled before execution.

## Map

| Directory | Command | Covers |
|---|---|---|
| `unit-global/`, `unit-pure/` | `npm run test-unit-node`, `test-unit-karma`, `test-unit-bun`, `test-unit-deno` | QUnit tests, one file per polyfill module |
| `unit-node/`, `karma/`, `unit-bun/`, `unit-deno/`, `unit-browser/` | the runners above | environments the unit bundles run in: Node, browsers via Karma and Playwright, Bun, Deno, and static HTML pages for manual runs. `karma/` is the browser stack every browser leg shares, with one runner per suite beside it |
| `saucelabs/` | `npm run test-saucelabs -- <URL of a branch directory> [commit]`, `test-saucelabs-runner` | global and pure browser pages via Sauce Connect. Runner tests need no session |
| `e2e-usage-pure/` | `npm run test-e2e-usage-pure`, `test-e2e-usage-pure-karma` | runtime behavior of polyfilled code after transformation |
| `transpiler-fixtures/` | the two plugin runners below | shared input/output fixtures for both emitters |
| `babel-plugin/`, `babel-plugin-v7/` | `npm run test-babel-plugin-fixtures`, `test-babel-plugin-fixtures-v7`, `test-babel-plugin-unit`, `test-babel-plugin-unit-os`, `test-babel-plugin-unit-v7` | Babel 8 and 7. Both use the [shared suite rules](babel-plugin/AGENTS.md) |
| `unplugin/` | `npm run test-unplugin-fixtures`, `test-unplugin-unit`, `test-unplugin-roundtrip` | structural fixture comparison, pre/post import sets, internals and no-op printing |
| `polyfill-provider/` | `npm run test-polyfill-provider` | shared decisions across parsers and `tsc` on scenarios and TypeScript fixtures |
| `transpiler-differential/` | `npm run test-transpiler-differential`, `test-transpiler-differential-cache` | generated runtime, stripped-realm, print and import checks. Run bare for verification. Run the separate cache tests for cache or replay changes |
| `transpiler-integration/` | `npm run test-transpiler-integration` | real bundlers x methods x phases, runtime-verified |
| `transpiler-perf/` | `npm run test-transpiler-perf`, `test-transpiler-perf-smoke` | transpiler perf gates and complexity-class discriminators |
| `e2e-libs/` | `npm run test-e2e-libs`, `test-e2e-libs-check-exercise`, `test-e2e-libs-runtime`, `test-e2e-libs-karma-run` | third-party libraries through both providers in Node and browsers including IE11 |
| `compat/` | `npm run compat-node`, `compat-bun`, `compat-cloudflare`, `compat-deno`, `compat-gas`, `compat-hermes`, `compat-rhino` | runtime feature probes, one runner per engine |
| `compat-data/`, `compat-tools/` | `npm run test-compat-data`, `test-compat-tools` | probe coverage, query API, return types and argument effects |
| `entries/` | `npm run test-entries` | that every entry point loads and pulls exactly the modules the compat data claims |
| `canon/` | `npm run test-canon` | the canon CLI's source index, cache invalidation and Git diffs |
| `type-definitions/` | `npm run test-type-definitions`, `test-type-definitions-all`, `npm run types-coverage` | `.d.ts` behavior and coverage |
| `builder/` | `npm run test-builder` | `@core-js/builder` |
| `service/` | `npm run test-service` | `@core-js/service` from compat-data handling through the Express adapter, and `@core-js/service-container`. Set `RUN_SERVICE_DOCKER_TEST=1` to include the Docker image. |
| `service/load/` | `npm run zxi -- tests/service/load/check.mjs`, `npm run test-service-load` | Offline harness checks and opt-in Docker load tests for Express and the standalone service |
| `promises/` | `npm run test-promises` | the Promises/A+ and ES6 promise conformance suites, in both flavors |
| `test262/` | `npm run test262` | selected ECMAScript conformance tests. Build the runtime bundle first and check exclusions in [the suite guide](test262/AGENTS.md) |
| `eslint/` | `npm run test-eslint` | code and Markdown linting |
| `codespell/` | `npm run codespell -- [paths]` | spelling; edit loops scope it with paths, gates run it bare |
| `publint/` | `npm run test-publint` | packaging metadata of every workspace package |
| `workflows/` | `npm run test-workflows` | rules shared by GitHub Actions workflows |
| `agents-md/` | `npm run test-agents-md` | the size limits of every `AGENTS.md`, the pointers to `agents/` files, and the `.npmignore` entries of both |
| `helpers/` | - | shared assertions, builders and environment constants under pure restrictions |
| `wpt-url-resources/` | - | Web Platform Tests data used by `unit-global/web.url.constructor.js` and its pure twin |
| `debug-get-dependencies/` | `npm run debug-get-dependencies` | prints the resolved dependency metadata of every module |

## Before running

- Rebuild entries, pure copies and compat data with `npm run prepare` after source changes. Run `npm run build-types` before type tests and the `tsc` checks in `test-polyfill-provider` and `test-babel-plugin-unit`.
- After runtime changes also run `npm run bundle-package`. Unit runners rebuild the test bundles but consume the prebuilt library bundle, including the minified version in Karma. Inner commands such as `test-unit-node-run` and `test-e2e-usage-pure-node` reuse the generated test bundles too.
- Before choosing the final checks for transpiler work, read `agents/transpiler-gates.md` for the scope of `npm run test-transpiling`, separate suites and performance checks. During editing use the nearest suite.
- Before comparing CI and local results, read `agents/ci-and-local-runs.md`. A single red matrix cell is a failure.

## Rules

- For transpiler work, including planning, findings, tests and integrations, read the [shared rules](../packages/core-js-polyfill-provider/AGENTS.md) and only the subject guides that apply
- Fit new coverage into the existing test structure. Before adding a test outside it, reconsider whether an existing suite and runner can cover the case. If an exception is still needed, ask the user before making the change
- Lock all the behavior a fix touches, including boundaries, negatives and forms that already passed - not only the case that failed
- Assertions come from the specification and from the feature's identity, never from the branches of the implementation under test
- Suites that run both in Node and in browsers must branch their `window`-dependent assertions on the environment instead of assuming a browser
- Account for every collected case exactly once after the last case runs. Fail with a nonzero exit code for failed rows. Check for silent skips even when the totals balance. Do not copy hard-coded corpus floors into new runners because scoped runs may be smaller.
- Explicit `OVERWRITE` runs may succeed as regeneration. Account for regenerated fixtures separately and verify without `OVERWRITE`. A verification run creating a missing baseline must fail.
- Report cleanup failures separately so they cannot mask a verdict. Catch removal errors even with `force`, which covers only `ENOENT`. If a later step consumes the output, failure to clear stale output before the run must stop it.
