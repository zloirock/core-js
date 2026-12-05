# e2e-libs

Real third-party libraries taken to the polyfill floor and executed there: each is bundled, down-compiled to ES5 by Babel, polyfilled by one of the two providers, then run in Node and in the browsers, real IE11 among them. `tests/transpiler-integration` proves the plugins survive a real bundler and `tests/e2e-usage-pure` proves a syntactic form is served; only this suite combines third-party code, both providers and the engine the polyfills exist for.

## Target environment

Node `^22.18.0 || >=24.11.0` under `zx` through `npm run zxi`; the CI job pins Node 26. The page programs under `harness/` are hand-written ES5, bound in ESLint to ES5 syntax and to the forbidden built-ins.

`npm run test-e2e-libs` chains `test-e2e-libs-check-exercise`, `test-e2e-libs-runtime` and `test-e2e-libs-karma-run`. It is not part of `npm test`: the `e2e-libs` CI job runs it, and locally it is run by hand. Each takes a library name as a positional filter, as in `npm run test-e2e-libs-runtime three`.

Both providers and preset-env compile for `SUPPORTED_ENGINES` in `cells.mjs` - IE 11, Chrome 38, Safari 7.1 and Firefox 15, the targets of the e2e-usage-pure bundles. IE11 alone would hide what the other three lack.

The browser leg runs out of `tests/karma`: Chromium, Firefox and WebKit anywhere, plus IE11 on CI or on a machine that has it (`tests/karma/internet-explorer.js` finds it). IE11 is the one engine no other tier here reaches, so the `e2e-libs` CI job runs on Windows, and no other job may run this suite: on a CI runner without IE11 the karma config starts it and fails. A green local run is therefore not a green CI.

## Dependencies

- The lockfile pins the fixtures and the build tools. `core-js` is linked to the workspace; `@core-js/pure`, both plugins, `oxc-parser`, `@core-js/builder` and `@swc/core` are not declared here and resolve from the root `node_modules`
- The versions held back, and why, are listed in `scripts/check-dependencies/config.mjs`. The `stage-js` override keeps Planck's peer on a release that supports Node 22
- A package in `TS_SOURCE_PACKAGES` must be declared in this `package.json` and hoisted as a single copy: `ts-sources.mjs` refuses to start when another package carries a nested one
- Rollup rather than rolldown: rolldown's generated wrapper bypasses the plugin chain and stays ES2015, and its built-in oxc rejects `target: 'es5'` and ignores `'ie11'`
- `tests/transpiler-integration/matrix.mjs` and `warning-policy.mjs` are imported across the directory boundary and must stay free of dependencies. The ES5 parse gate is `scripts/assert-es5.mjs`
- `deadline.mjs` is imported by `tests/karma/helpers.mjs`, in CI jobs where this directory is not installed. It, `deadline-exercise.mjs` and `diagnostics.mjs` use Node built-ins only: no `zx` globals, nothing from this `node_modules`

## Layout

- `libraries.mjs` - the registry; every file in `exercises/` except the two helpers must be registered
- `cells.mjs` - the axes, from `tests/transpiler-integration/matrix.mjs`, and the identity of a cell: its label, path segments, snapshot file and group
- `bundle.mjs` - `buildCell`: the plugin chain and the gates every build passes. The order of the chain is load-bearing, and the comments there say why. `babel.mjs` configures the down-compile, `ts-sources.mjs` serves `TS_SOURCE_PACKAGES` from their TypeScript sources
- `check-exercise.mjs`, `runtime.mjs` and `tests/karma/e2e-libs.mjs` - the three runners
- `raw-exercise.mjs`, `preflight.mjs` and `stripped-realm.mjs` - the realms a cell runs in under Node: the exercise unbundled, the bundle in a full environment, and the `usage-pure` bundle with the built-ins of `tests/transpiler-differential/strip-manifest.mjs` deleted
- `snapshots.mjs`, `manifest.mjs`, `input.mjs` and `page.mjs` - what a run records: the baselines, `artifacts/manifest.json`, the versions it was fed and the pages of a cell
- `output.mjs` prints every line a run says about itself; `diagnostics.mjs` formats a failure
- `harness/` - the page programs. `tests/karma/e2e-libs-diagnostics.mjs` - the known IE11 errors
- `suite-tests.mjs` and `suite-probe.mjs` - the tests of the suite itself, started by `check-exercise.mjs`
- `snapshots/` is committed; `artifacts/` is generated and gitignored

## The matrix

`runtime.mjs` builds every (library x method x provider x phase) cell once and hands that build to every consumer: the gates, the snapshot, the Node realms and the page the browsers run. Keep it that way - the set that is snapshotted and the bundle that is executed are then the same build.

- `@core-js/babel-plugin` has no phase, so its injected set is the reference, stored whole. Each `@core-js/unplugin` phase is stored as a delta from it, and a phase that agrees with it keeps no file: a missing delta file reads as an empty delta. `entry-global` has no snapshot. Its expansion never reads the library, so the reference alone builds it, except for the first library of the registry: there unplugin builds it too and must expand the entry alike
- `SKIPPED_METHODS` in `libraries.mjs` takes a library out of a method: those cells are not built and keep no baseline
- Build gates: no external imports, an ES5 parse, a minimum of workspace core-js in the bundle, and a non-empty injection set with nothing injected into `exercises/checks.mjs`
- Runtime gates: the snapshot, the pre-flight and, for `usage-pure`, the stripped realm. Every realm must return the labels of the raw exercise, in order
- Browser gates: one result per frame and browser. Only a cell listed in `e2e-libs-diagnostics.mjs` with its exact IE11 error is a diagnostic rather than a failure
- An exercise exception in unplugin's `pre` phase is a diagnostic in the stripped realm: Babel emits its helpers after `pre` has run, so their polyfills are missing there
- A green cell proves the exercise executes, not that every site was detected: a global polyfill patches the prototype once, so one detected use masks a missed sibling. Per-site detection belongs to `tests/unplugin/unit.mjs`. `usage-pure` has no such masking, but only for a built-in the stripped realm deletes or IE11 lacks

## Rules

### Choosing a library

Only headless computational libraries qualify: core-js cannot make DOM or stream code run on IE11. A new one needs a reason on an axis:

- topology - the size and shape of the module graph. Keep the small-modules, mid-sized-graph and monolith profiles represented
- phase - TypeScript sources, `isolatedModules`-clean and listed in `TS_SOURCE_PACKAGES`, so that unplugin's `pre` sees what `post` no longer does
- surface - polyfills the library's own frames reach that no library in the corpus does, measured against the union of the reference baselines, in `usage-pure` above all
- syntax - a form whose down-compiled output needs a polyfill the library never names itself. A spread or a `for-of` in a library that also names `Array.from` adds nothing

A module that is injected but never executed adds nothing, so the exercise has to drive the path that calls it. Two forms cannot be reached at all: a dynamic `import()` survives into the UMD bundle and the ES5 gate rejects it, and decorators are compiled away before a package is published.

### Exercises

- One deterministic exercise per library, exporting `run()` that returns `{ checks }`. Its header states which axis the library is here for, what the exercise drives and what it avoids
- The library's own code has to reach for what the target lacks; an exercise reaching for it on the library's behalf tests Babel's helpers instead. Judge a check by which frame makes the call: `from(new Set(...))` counts, `[...new Set(...)]` does not. Two quiet forms of the same mistake: a built-in handed as a value to a call the provider cannot resolve, as in `.map(Number)` on what a library returned, imports the whole namespace, and a field of the exercise named like a core-js instance method (`at`) is read as one. A drifted snapshot prints the module each entry was injected into, and one injected only under `exercises/` is owed to the exercise
- A check must redden under an identity implementation of the mechanism it names. Replace the operator, addon or serializer with one that hands its input back - a module with `export * from '<lib>'` plus one overridden name, imported in the exercise's place - and rerun: a check that stays green describes its input
- Checks assert version-robust invariants defined by the input or by the library's documented API, never totals observed from a run
- A collision between a library member and a core-js instance method is deliberate coverage: `usage-pure` rewrites those call sites, and the helper has to hand back the library's member
- `exercises/checks.mjs` is the comparison all exercises share. It must work without polyfills, both providers skip it, and the build fails on any injection attributed to it. It compares JSON-like values only, so an exercise turns a collection, a typed array or a class instance into arrays and plain records before it checks them
- An exercise spawns no processes: a child that hangs is killed alone, and nothing looks for what it started

### What only IE11 sees

Node, the stripped realm and the local browsers answer all of these with a native, so the cell is green everywhere until the browser leg on CI. Screen a new library and a dependency update by running the built cells in a `node:vm` realm given the IE11 shape before the bundle loads, in both a `usage-global` and a `usage-pure` cell.

- Typed arrays: IE11 has only `set` and `subarray`, and `usage-pure` cannot serve typed-array prototype methods or statics at all. Neither an exercise nor a library path it drives may route a typed array through one. Indexing is fine
- RegExp: IE11 refuses the `u`, `s` and `y` flags, lookbehind, named groups and `\p{}`. The ES5 gate validates regex literals only, so a `new RegExp(source, flags)` reaches the engine as written. Only the global version installs the core-js wrapper, which emulates `s`, `y` and named groups
- Built-ins the code takes from the engine rather than from a name a provider can rewrite. Type detection through `Object.prototype.toString`, which the pure version may not patch: a pure `Map` answers `[object Object]`. A constructor taken off an instance's prototype: IE11's `Error` keeps `Error(number, description)`, so `new Error(message, { cause })` puts the options into the message. An exercise must not assert through these, but may still drive them
- `DOMException` is an interface object rather than a constructor, so a library that extends it while its modules load cannot be built there
- A global read through an alias imported from another module is invisible to both providers, which analyse one module at a time
- The strip manifest is shared with the differential and unit legs, so widening it is not this suite's call alone, and non-configurable constants and well-known symbols cannot be stripped at all

### Page programs

`trap.js`, `shared.js`, `frame.js` and `banner.js` share a realm with a bundle. Nothing in them may call a method the bundle can replace: a verdict computed with `Array.prototype.filter` counts failures using the code under test. The one unavoidable call is `then`, with the rejection handler passed to that same call. The banner of the artifact page and the browser leg are one instrument and carry the same guards, since the page is what CI uploads when the job fails.

### Running

- Isolation is a requirement: `mode: 'full'` patches globals permanently, so the pre-flight forks a child per bundle and the browser leg loads each bundle into an iframe of its own. Co-loading lets one cell's injection mask another cell's miss. Two controls open every karma session - the first poisons `Array.prototype` in its frame, the second must not see it - and red there voids the run. A cell some browser never reported on is red
- Never regenerate a snapshot blindly: read the drift, rerun with `OVERWRITE=1`, then repeat the same command without it. Deltas are measured from the reference, so a movement both providers share changes the reference file alone, and a delta file that changes is the providers disagreeing
- The runtime tier shards over processes through `runShards` in `tests/babel-plugin/fixture-shards.mjs`; `E2E_LIBS_SHARDS` sets the count, half of the cores by default. A shard takes whole (library x method) groups, because every unplugin cell is diffed against the babel-plugin cell of its group. Only the parent clears `artifacts/` and writes the manifest. A shard reports through the marker line that ends its stdout, so nothing may print after it
- A run clears `artifacts/`, and its manifest describes that run alone, filtered or not; the browser leg runs what the manifest lists. Two runs at once in one checkout race, so do not start two
- Timings and sizes are reported, never asserted, and never quoted in prose or in a comment. A count taken off a build may be quoted only together with the build it came from
