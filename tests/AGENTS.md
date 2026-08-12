# tests

## Target environment

Runners, harnesses and fixture tooling are Node `^22.18.0 || >=24.11.0`, mostly zx scripts started through `npm run zxi`. Inside such a script the zx globals are ambient - do not import them - and the npm script is the only way to start one: a bare `node` loses the bootstrap's ambient globals and local dependencies; the rest of the bootstrap's contract, the list of those globals included, is in `scripts/AGENTS.md`. That is the tier of everything here except the code that is itself under test, and the suites that run such code state their own tier in their own `AGENTS.md`. They are not the same: the compat probes sit on the polyfill baseline, while the QUnit suites are modern syntax transpiled before it runs.

The full development gate follows the engine requirements of the [root composite runner](../scripts/AGENTS.md#target-environment). The published tooling packages declare their own consumer range.

## Map

| Directory | Command | Covers |
|---|---|---|
| `unit-global/`, `unit-pure/` | `npm run test-unit-node`, `test-unit-karma`, `test-unit-bun`, `test-unit-deno` | QUnit tests, one file per polyfill module |
| `unit-node/`, `karma/`, `unit-bun/`, `unit-deno/`, `unit-browser/` | the runners above | environments the unit bundles run in: Node, browsers via Karma and Playwright, Bun, Deno, and static HTML pages for manual runs |
| `saucelabs/` | `npm run test-saucelabs -- <URL of a branch directory> [commit]`, `test-saucelabs-runner` | the global and pure `unit-browser` pages in the Sauce Labs browsers that CI lacks; the Pages workflow serves the build of the triggering commit through Sauce Connect, without waiting for the deploy; the runner's own tests run without a session |
| `e2e-usage-pure/` | `npm run test-e2e-usage-pure`, `test-e2e-usage-pure-karma` | runtime behavior of polyfilled code after transformation |
| `transpiler-fixtures/` | the two plugin runners below | shared input/output fixtures for both emitters |
| `babel-plugin/`, `babel-plugin-v7/` | `npm run test-babel-plugin`, `-unit`, `-v7`, `-unit-v7` | `@core-js/babel-plugin` against `@babel/core` 8 and 7 |
| `unplugin/` | `npm run test-unplugin`, `test-unplugin-unit`, `test-unplugin-roundtrip` | `@core-js/unplugin` - the fixture gate holds the output structurally to the babel baseline; roundtrip is the no-op print gate |
| `polyfill-provider/` | `npm run test-polyfill-provider` | the provider itself: resolvers, detectors, helpers, options, cross-parser equivalence, escape-analysis domains - and the `tsc` gate over every TypeScript source its suites and the transpiler fixtures hold |
| `transpiler-differential/` | `npm run test-transpiler-differential`, `test-transpiler-differential-cache` | a generated corpus checked four ways: native == babel == unplugin at runtime, matching import sets, the stripped-realm oracle, and the print-through leg (printed source must reproduce native). Evaluations are cached across runs, so a repeat costs what the edit changed - run it bare, the `pure` / `babel` / `unplugin` tokens narrow what is under test, not the runtime. Run the second command separately after changing the cache or its replay logic; the differential matrix alone does not exercise these cases |
| `transpiler-integration/` | `npm run test-transpiler-integration` | real bundlers x methods x phases, runtime-verified |
| `transpiler-perf/` | `npm run test-transpiler-perf`, `test-transpiler-perf-smoke` | transpiler perf gates and complexity-class discriminators |
| `e2e-libs/` | `npm run test-e2e-libs`, `test-e2e-libs-runtime`, `e2e-libs-pipeline`, `e2e-libs-throughput` | real libraries taken to the ES5 floor through both providers, executed in Node and in real IE11 |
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
| `helpers/` | - | the custom QUnit assertions, the fixture builders and the environment constants every suite imports; restricted like the pure tests, because they import it |
| `wpt-url-resources/` | - | Web Platform Tests data used by `unit-global/web.url.constructor.js` and its pure twin |
| `debug-get-dependencies/` | `npm run debug-get-dependencies` | prints the resolved dependency metadata of every module |

`bundles/` directories are generated and gitignored. The suites build the bundles they need; the inner scripts they delegate to - `test-unit-node-run`, `test-e2e-usage-pure-node` and the like - reuse prebuilt ones. Two silent gaps. The karma unit legs also load `packages/core-js-bundle/index.js` and `minified.js`, which come from `npm run bundle-package`, so run `npm run bundle` after changing runtime code. And nothing here regenerates the pipeline's output, which `entries/`, the transpiler suites and the type tests all read - so `npm run prepare`, plus `npm run build-types` for the types the type tests and that `tsc` gate read, comes first.

`npm run test-transpiling` is the composite that runs every plugin and provider suite - the fixture and unit runners, e2e, the differential and integration. Its e2e member is the NODE leg alone (`test-e2e-usage-pure` delegates to `test-e2e-usage-pure-node`): the browser leg is its own script, `test-e2e-usage-pure-karma`, which `npm test` runs as a separate member right after this composite. The stripped Babel and pre+post legs also run with a synthetic window, so they exercise window-present branches without native features. Full-environment window branches, single pre/post window branches and real browser host behavior still require the karma script. It is a VERY heavy run and the final gate of transpiler work that reaches what its members share: one pass, right before the work is handed off - a single plugin's fixtures cannot see a regression that shifts both emitters the same way - and a superset, so putting a member on the same invocation line runs that suite twice. Work confined to one emitter or one host's adapter ends with the members that execute it instead. The edit loop takes the suite nearest the change instead, and the differential is normally scoped there by its combinable tokens: `pure` skips the usage-global leg, `babel` / `unplugin` runs one emitter - `npm run test-transpiler-differential pure babel` is the typical loop shape for emitter work. The perf gates are not in it: they are measured by the clock, and CI resources swing enough that a matrixed cell goes red on noise alone, so there they get a job of their own. Locally they run right after the composite - in `npm test`, and at the end of transpiler work that can move the cost they measure. `e2e-libs/` is not part of it and runs beside it in `npm test`, because it verifies the same emitters against code nobody wrote for them; the leg that decides the real floor there is the browser one of the `e2e-libs` CI job, so a plugin change can be green in everything you ran and red in CI.

CI is not the same run as yours, in three ways: the suites differ in both directions - for example, `test262` and the `check` group are in no workflow, while the wider type-definition matrix runs only there; karma adds IE11 and the lint job installs `codespell`, and both join a local run only on a machine that already carries them, so the bottom of the baseline and the spelling gate are exercised there unconditionally; and most heavier jobs are matrixed over the three operating systems and the whole supported Node range, of which you run one point. The differential has its own job with only Windows / Node 22 and Ubuntu / latest Node; its cache suite stays in the full transpiling matrix. So a green CI is not a green `npm test` nor the other way round, and a single red matrix cell is a real failure.

For routine agent perf checks, including the final check of work unrelated to performance, use `npm run test-transpiler-perf-smoke` (1 measured pass, no warmup), also used by the local composite. The bare `test-transpiler-perf` command defaults to warmup and 3 measured passes, as used in CI and for performance investigations and before/after timing conclusions; see `transpiler-perf/AGENTS.md`.

The denser suites carry their own `AGENTS.md` with the conventions of the area; the rows above are the map, not the whole story.

The unplugin fixture runner also checks usage fixtures through `pre -> post` on one instance and filename, including error baselines. It compares exact import sets (including absolute paths and package aliases) with the single pass already held to the Babel baseline or its explicit sidecar. Entry-global has no pre+post mode. Phase comparisons have separate counters and a corpus floor; regeneration does not verify them. Existing exact import differences in `unplugin/phase-imports.mjs` are reported as open debt, never as passed parity: a changed or stale difference fails. `npm run test-unplugin -- --strict-pre-post` also fails on that remaining debt. Removing a fixture or skipping its phase check cannot silently retire its record. This import gate does not prove runtime equivalence or structural parity; those remain separate oracles.

## Rules

- Fit new coverage into the existing test structure. Before adding a test outside it, reconsider whether an existing suite and runner can cover the case. If an exception is still needed, ask the user before making the change
- A test that exposes a bug is never deleted or retargeted
- Lock all the behavior a fix touches, including boundaries, negatives and forms that already passed - not only the case that failed
- Assertions come from the specification and from the feature's identity, never from the branches of the implementation under test
- Suites that run both in Node and in browsers must branch their `window`-dependent assertions on the environment instead of assuming a browser
- A runner's summary is a claim about a denominator, so it carries both halves: an identity saying every collected case left through exactly one counter, and a FLOOR under the count that actually compared. Read the counter where the collecting ENDS, never mid-file: a summary computed above later call sites reports them as text and gates on none of them, and that run is green with a smaller denominator nobody reads. The identity alone is scale-free - it holds just as well when the whole corpus left through a declared skip, which is what a comparator that stopped comparing produces, and that run is byte-identical to a clean one but faster. An explicit `OVERWRITE` run may succeed as regeneration: count its fixtures separately, reconcile the whole corpus, and require a run without `OVERWRITE` for verification. A verification run that creates a missing baseline must fail rather than report a pass
