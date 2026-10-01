# tests

## Target environment

Runners, harnesses and fixture tooling are Node `^22.18.0 || >=24.11.0`, mostly zx scripts started through `npm run zxi`. Inside such a script the zx globals are ambient - do not import them - and the npm script is the only way to start one: a bare `node` loses the bootstrap's ambient globals and local dependencies; the rest of the bootstrap's contract, the list of those globals included, is in `scripts/AGENTS.md`. That is the tier of everything here except the code that is itself under test, and the suites that run such code state their own tier in their own `AGENTS.md`. They are not the same: the compat probes sit on the polyfill baseline, while the QUnit suites are modern syntax transpiled before it runs.

The full development gate follows the engine requirements of the [root composite runner](../scripts/AGENTS.md#target-environment). The published tooling packages declare their own consumer range.

## Map

| Directory | Command | Covers |
|---|---|---|
| `unit-global/`, `unit-pure/` | `npm run test-unit-node`, `test-unit-karma`, `test-unit-bun`, `test-unit-deno` | QUnit tests, one file per polyfill module |
| `unit-node/`, `karma/`, `unit-bun/`, `unit-deno/`, `unit-browser/` | the runners above | environments the unit bundles run in: Node, browsers via Karma and Playwright, Bun, Deno, and static HTML pages for manual runs. `karma/` holds the browser stack every browser leg in the repo shares - the config, the Playwright launcher, the retry policy and the install behind them - and one runner per suite beside them, with a configuration of its own built on the shared one where a suite needs it |
| `saucelabs/` | `npm run test-saucelabs -- <URL of a branch directory> [commit]`, `test-saucelabs-runner` | the global and pure `unit-browser` pages in the Sauce Labs browsers that CI lacks; the Pages workflow serves the build of the triggering commit through Sauce Connect, without waiting for the deploy; the runner's own tests run without a session |
| `e2e-usage-pure/` | `npm run test-e2e-usage-pure`, `test-e2e-usage-pure-karma` | runtime behavior of polyfilled code after transformation |
| `transpiler-fixtures/` | the two plugin runners below | shared input/output fixtures for both emitters |
| `babel-plugin/`, `babel-plugin-v7/` | `npm run test-babel-plugin`, `-unit`, `-unit-os`, `-v7`, `-unit-v7` | `@core-js/babel-plugin` against `@babel/core` 8 and 7 |
| `unplugin/` | `npm run test-unplugin`, `test-unplugin-unit`, `test-unplugin-roundtrip` | `@core-js/unplugin` - the fixture gate holds the output structurally to the babel baseline; roundtrip is the no-op print gate |
| `polyfill-provider/` | `npm run test-polyfill-provider` | the provider itself: resolvers, detectors, helpers, options, cross-parser equivalence, escape-analysis domains - and the `tsc` gate over every TypeScript source its suites and the transpiler fixtures hold |
| `transpiler-differential/` | `npm run test-transpiler-differential`, `test-transpiler-differential-cache` | a generated corpus checked four ways: native == babel == unplugin at runtime, matching import sets, the stripped-realm oracle, and the print-through leg (printed source must reproduce native). Evaluations are cached across runs, so a repeat costs what the edit changed - run it bare, the `pure` / `babel` / `unplugin` tokens narrow what is under test, not the runtime. Run the second command separately after changing the cache or its replay logic; the differential matrix alone does not exercise these cases |
| `transpiler-integration/` | `npm run test-transpiler-integration` | real bundlers x methods x phases, runtime-verified |
| `transpiler-perf/` | `npm run test-transpiler-perf`, `test-transpiler-perf-smoke` | transpiler perf gates and complexity-class discriminators |
| `e2e-libs/` | `npm run test-e2e-libs`, `test-e2e-libs-check-exercise`, `test-e2e-libs-runtime`, `test-e2e-libs-karma-run` | real libraries taken to the ES5 floor through both providers, executed in Node and in the browsers, real IE11 among them |
| `compat/` | `npm run compat-node`, `compat-bun`, `compat-deno`, `compat-hermes`, `compat-rhino` | runtime feature probes, one runner per engine |
| `compat-data/`, `compat-tools/` | `npm run test-compat-data`, `test-compat-tools` | that every module in the data has a probe and vice versa; the query API; and the return-type registry - its shape, and what it says a static does with its arguments, held to the engine's implementation and to core-js's |
| `entries/` | `npm run test-entries` | that every entry point loads and pulls exactly the modules the compat data claims |
| `canon/` | `npm run test-canon` | the canon CLI's source index, cache invalidation and Git diffs |
| `type-definitions/` | `npm run test-type-definitions`, `-all`, `npm run types-coverage` | `.d.ts` behavior and coverage |
| `builder/` | `npm run test-builder` | `@core-js/builder` |
| `promises/` | `npm run test-promises` | the Promises/A+ and ES6 promise conformance suites, in both flavors |
| `test262/` | `npm run test262` | the official ECMAScript test suite |
| `eslint/` | `npm run test-eslint` | the flat config itself lives here, in `eslint.config.js` |
| `codespell/` | `npm run codespell [paths]` | spelling; edit loops scope it with paths, gates run it bare |
| `publint/` | `npm run test-publint` | packaging metadata of every workspace package |
| `workflows/` | `npm run test-workflows` | rules shared by GitHub Actions workflows |
| `agents-md/` | `npm run test-agents-md` | the size limits of every `AGENTS.md`, the pointers to `agents/` files, and the `.npmignore` entries of both |
| `helpers/` | - | the custom QUnit assertions, the fixture builders and the environment constants every suite imports; restricted like the pure tests, because they import it |
| `wpt-url-resources/` | - | Web Platform Tests data used by `unit-global/web.url.constructor.js` and its pure twin |
| `debug-get-dependencies/` | `npm run debug-get-dependencies` | prints the resolved dependency metadata of every module |

`bundles/` directories are generated and gitignored. The suites build the bundles they need; the inner scripts they delegate to - `test-unit-node-run`, `test-e2e-usage-pure-node` and the like - reuse prebuilt ones. Two silent gaps:

- The karma unit legs also load `packages/core-js-bundle/index.js` and `minified.js`, which come from `npm run bundle-package`, so run `npm run bundle` after changing runtime code
- Nothing here regenerates the pipeline's output, which `entries/`, the transpiler suites and the type tests all read - so `npm run prepare`, plus `npm run build-types` for the types the type tests and that `tsc` gate read, comes first

`npm run test-transpiling` is the composite that runs every plugin and provider suite - the fixture and unit runners, e2e, the differential and integration. Before choosing the final run of transpiler work - what the composite covers and leaves out, when its members are enough, where the perf gates go - read `agents/transpiler-gates.md`.

CI is not the same run as yours:

- The suites differ in both directions - for example, `test262` and the `check` group are in no workflow, while the wider type-definition matrix runs only there
- Karma adds IE11 and the lint job installs `codespell`, and both join a local run only on a machine that already carries them, so the bottom of the baseline and the spelling gate are exercised there unconditionally
- Most heavier jobs are matrixed over the three operating systems and the whole supported Node range, of which you run one point
- The differential has its own job, on Ubuntu with the latest Node alone, and its cache suite is in no workflow

So a green CI is not a green `npm test` nor the other way round, and a single red matrix cell is a real failure.

The denser suites carry their own `AGENTS.md` with the conventions of the area; the rows above are the map, not the whole story.

## Rules

- Fit new coverage into the existing test structure. Before adding a test outside it, reconsider whether an existing suite and runner can cover the case. If an exception is still needed, ask the user before making the change
- Lock all the behavior a fix touches, including boundaries, negatives and forms that already passed - not only the case that failed
- Assertions come from the specification and from the feature's identity, never from the branches of the implementation under test
- Suites that run both in Node and in browsers must branch their `window`-dependent assertions on the environment instead of assuming a browser
- A runner's summary is a claim about a denominator: every collected case leaves through exactly one counter, and a failed row carries a nonzero exit code
  - Read the counter where the collecting ENDS, never mid-file: a summary computed above later call sites reports them as text and gates on none of them, and that run is green with a smaller denominator nobody reads
  - The identity alone is scale-free - it holds just as well when the whole corpus left through a declared skip, which is what a comparator that stopped comparing produces. Do not answer that with a hard-coded floor under the corpus size: a narrowed run is legitimate, and the number goes stale with every change of the corpus. The floors some runners already carry are decisions of their areas, not a pattern to copy
  - An explicit `OVERWRITE` run may succeed as regeneration: count its fixtures separately, reconcile the whole corpus, and require a run without `OVERWRITE` for verification. A verification run that creates a missing baseline must fail rather than report a pass
- Cleanup never speaks for the case. An `rm` that throws from a bare `finally` replaces the reason the case failed with the reason a file could not be deleted, and reddens one that passed - `force` covers only `ENOENT`, and a file a tool still holds open raises something else. Remove inside its own `try`, report the failure and never rethrow it: a leftover temp file cannot break a run, and a displaced verdict is a defect attributed to the wrong code. A wipe that stands outside every verdict is the other case - there it is output a later step reads back, and a removal that fails has to stop the run
