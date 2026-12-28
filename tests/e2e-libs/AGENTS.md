# e2e-libs

Real third-party libraries taken to the polyfill floor and executed there: each is bundled, down-compiled to ES5 by Babel, polyfilled by one of the two providers, then run in Node and in the browsers, real IE11 among them. `tests/transpiler-integration` proves the plugins survive a real bundler and `tests/e2e-usage-pure` proves a syntactic form is served; only this suite combines third-party code, both providers and the engine the polyfills exist for.

## Target environment

Use the [development baseline](../../AGENTS.md#target-environment) under `zx` through `npm run zxi`. The page programs under `harness/` are hand-written ES5, bound in ESLint to ES5 syntax and to the forbidden built-ins.

- `npm run test-e2e-libs` chains `test-e2e-libs-check-exercise`, `test-e2e-libs-runtime` and `test-e2e-libs-karma-run`. The three inner scripts each take a library name as a positional filter (and `test-e2e-libs-check-exercise` also accepts an exercise file path), as in `npm run test-e2e-libs-runtime three`
- It is not part of `npm test` (and is ignored by `scripts/prepare-monorepo.mjs` so `npm run refresh` leaves its lockfile intact): the `e2e-libs` CI job runs it, and locally it and its dependency updates are run by hand
- Both providers and preset-env compile for `SUPPORTED_ENGINES` in `cells.mjs`, the targets of the e2e-usage-pure bundles: IE11 alone would hide what the others lack
- The browser leg runs out of `tests/karma`: the local browsers anywhere, plus IE11 on CI or on a machine that has it. IE11 is the one engine no other tier here reaches, so the CI job runs on Windows, and no other job may run this suite: on a CI runner without IE11 the karma config starts it and fails. A green local run is therefore not a green CI

## Dependencies

- The lockfile pins the fixtures and the local Rollup/Babel toolchain (`@babel/core` and `@babel/plugin-transform-typescript` stay declared here alongside `@babel/preset-env` so the standalone `npm install` keeps one Babel 8 copy despite `@rollup/plugin-babel`'s `^7` peer range). `core-js` is linked to the workspace; the other workspace packages resolve from the root `node_modules`
- The versions held back, and why, are listed in `scripts/check-dependencies/config.mjs`. The `stage-js` override keeps Planck's peer on a release that supports Node 22
- Rollup rather than rolldown: rolldown's generated wrapper bypasses the plugin chain and stays ES2015, and its built-in oxc rejects `target: 'es5'` and ignores `'ie11'`
- `matrix.mjs` and `warning-policy.mjs` are imported from `tests/transpiler-integration` without installing that directory; its `AGENTS.md` holds the rule that keeps them importable
- `runWithDeadline` runs the module it is handed in a bare `node` child, so that module and everything it loads, `exercises/` included, stay zx-free. The deadline and diagnostics helpers use only Node built-ins

## Layout

- `libraries.mjs` - the registry, and the methods a library is taken out of; every file in `exercises/` except the two helpers (`checks.mjs`, `process-env.mjs`) must be registered
- `cells.mjs` - the axes, from `tests/transpiler-integration/matrix.mjs`, and the identity of a cell: its label, path segments, snapshot file and group
- `bundle.mjs` - `buildCell`: the plugin chain and the gates every build passes (`payload.mjs` checks workspace core-js payload, `paths.mjs` holds shared paths). The order of the chain is load-bearing, and the comments there say why. `babel.mjs` configures the down-compile, `ts-sources.mjs` serves `TS_SOURCE_PACKAGES` from their TypeScript sources and says what a listed package needs
- `check-exercise.mjs`, `runtime.mjs` and `tests/karma/e2e-libs.mjs` - the three runners
- `raw-exercise.mjs`, `preflight.mjs` and `stripped-realm.mjs` - the realms a cell runs in under Node: the exercise unbundled, the bundle in a full environment, and the `usage-pure` bundle with the built-ins of `tests/transpiler-differential/strip-manifest.mjs` deleted
- `snapshots.mjs`, `manifest.mjs` and `page.mjs` - what a run records: the baselines, `artifacts/manifest.json` and the pages of a cell
- `diagnostics.mjs` - formats exercise and realm failure messages
- `harness/` - the page programs. Under `tests/karma/`: `e2e-libs.conf.js`, `e2e-libs-results.mjs`, `e2e-libs-diagnostics.mjs` (known IE11 errors) and `e2e-libs-tests.mjs`
- `suite-tests.mjs` - lightweight invariant checks of the suite itself, started by `check-exercise.mjs`
- `scripts/assert-es5.mjs` - the ES5 parse gate, shared with the e2e-usage-pure bundles
- `snapshots/` is committed; `artifacts/` is generated and gitignored

## The matrix

`runtime.mjs` builds every matrix cell once and hands that build to every consumer: the gates, the snapshot, the Node realms and the page the browsers run. Keep it that way - the set that is snapshotted and the bundle that is executed are then the same build.

- `@core-js/babel-plugin` has no phase, so its injected set is the reference, and each `@core-js/unplugin` phase is a delta from it; `snapshots.mjs` says how each is stored and `cells.mjs` which cells keep a baseline
- Every realm must return the labels of the raw exercise, in order
- Two outcomes are diagnostics rather than failures: an exercise exception of unplugin's `pre` phase in the stripped realm (`strippedFails`), since Babel emits its helpers after `pre` has run, and a cell listed in `e2e-libs-diagnostics.mjs` failing on IE11 with its exact error
- A green cell proves the exercise executes, not that every site was detected: a global polyfill patches the prototype once, so one detected use masks a missed sibling. Per-site detection belongs to `tests/unplugin/unit.mjs`. `usage-pure` has no such masking, but only for a built-in the stripped realm deletes or IE11 lacks

## Tasks

- Before adding or replacing a library, read `agents/choosing-a-library.md`
- Before writing or changing an exercise or a check, read `agents/writing-an-exercise.md`
- Before adding a library, updating a dependency of the corpus or judging a cell that is red on IE11 alone, read `agents/ie11-only-failures.md`

## Page programs

`trap.js`, `shared.js`, `frame.js` and `banner.js` share a realm with a bundle, so nothing in them may call a method the bundle can replace: a verdict computed with `Array.prototype.filter` counts failures using the code under test. The captures stand at the top of `trap.js` and `shared.js`, and `shared.js` names the one unavoidable call. The banner of the artifact page and the browser leg are one instrument and carry the same guards, since the page is what CI uploads when the job fails.

## Running

- One bundle per realm, in every tier: `mode: 'full'` patches globals permanently, so co-loading lets one cell's injection mask another cell's miss. Each Node runner (`raw-exercise.mjs`, `preflight.mjs`, `stripped-realm.mjs`) forks a child per run under a deadline, the browser leg loads each into an iframe of its own, and two controls open every karma session to prove the frames are apart; red there voids the run
- Never regenerate a snapshot blindly: read the drift, rerun with `OVERWRITE=1` (it exits nonzero whenever a baseline is written or removed), then repeat the same command without it to verify. Deltas are measured from the reference, so a movement both providers share changes the reference file alone, and a delta file that changes is the providers disagreeing
- The runtime tier shards over processes through `runShards` in `tests/babel-plugin/fixture-shards.mjs`, defaulting to half of `os.cpus().length` (overridden by `E2E_LIBS_SHARDS`). In CI, `E2E_LIBS_RUNNER=index/total` first takes every `total`-th `(library x method)` group starting at `index`, so each runner builds and runs Karma on its own slice without merging artifacts; the orphan check still covers the whole registry. A shard takes whole (library x method) groups, only the parent clears `artifacts/` and writes the manifest, and nothing may print after the marker line that ends a shard's stdout
- `runtime.mjs` clears `artifacts/`, and the browser leg runs what its manifest lists (replacing `browser-results.json` and updating `cell.karma`). Two runs at once in one checkout race, so do not start two
- Timings and sizes are reported, never asserted, and never quoted in prose or in a comment. A count taken off a build may be quoted only together with the build it came from
