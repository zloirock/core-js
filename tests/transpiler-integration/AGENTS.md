# transpiler-integration

Real-bundler checks for `@core-js/babel-plugin` and `@core-js/unplugin`: every supported bundler, injection method and phase, plus targeted host-boundary and Vite `id-flow` checks.

## Target environment

Use the [development baseline](../../AGENTS.md#target-environment), with bundler ranges in `package.json` and exact versions locked in `package-lock.json`. Run with `npm run test-transpiler-integration`. Most cases build into a temporary directory and run in isolation.

## Layout

- `bundlers.mjs` - one adapter per bundler, keeping `runner.mjs` focused on the matrix
- `matrix.mjs` and `warning-policy.mjs` - matrix axes and rollup-family warning policy. `tests/e2e-libs` imports both without installing this directory, so keep them dependency-free; edits affect both suites
- `runner.mjs` - matrix legs (adapters, `babel`, `bun`), `id-flow` legs (`runIdFlow`, `idFlowForms`) and invocation of the standalone case modules below
- `runtime.mjs` and `runtime-tests.mjs` - fresh-worker verification (`verifyResult`, `assertRefsDeclared`) and self-tests checking that an earlier global install cannot mask missing injection
- `asset-externals.mjs` - asset/worker URL discovery, optional entries, external loading and absolute ESM imports
- `compiled-helpers.mjs` - Babel helper producers run between injection stages
- `host-boundaries.mjs` - host loader, module-type, `noParse` and compiled-component rules
- `leading-comments-maps.mjs` - leading pragmas and source map composition in esbuild and Vite
- `vite-handoff.mjs` - Vite dev-server request contexts, overlapping rebuilds and cached transforms
- `input-<method>.js`, `input-phases.js`, `input-phases-global.js`, `input-dynamic.js` - matrix fixture entries
- `lazy-chunk.js` - dynamically imported module written so its value requires the polyfill in the chunk, not only the loader
- `id-flow/` - Vite HTML / Vue SFC / worker fixture project driven by `runIdFlow`

## Rules

- Matrix and behavioral checks assert the runtime result of the built bundle, not its text (the only non-executed bundler-graph exceptions are the Vite `id-flow` legs below and the four `asset and worker URL discovery` cells in `asset-externals.mjs`, which inspect the emitted asset/worker files and references in the entry chunk without executing browser output). Bundles checked through `verifyResult` in `runtime.mjs` also run `assertRefsDeclared` for entry and chunks; paths executed outside `verifyResult` do not
- Keep fixture inputs on features that actually get polyfilled, so a run cannot pass without injection. `input-entry-global.js` also carries an excluded control entry that must stay absent in a fresh realm, so a build no provider touched fails
- Split dynamic-import legs go through `verifySplitDynamic` in `runtime.mjs` (separate lazy chunk, with and without native features, plus native `Promise.all` stripped for chunk-loader bundlers)
- The adapter matrix targets IE11 with `mode: 'full'` and `version: 'node_modules'`; standalone case modules pin `version: '4.0'` on host builds
- Disable Babel config lookup in every transform call so the working directory cannot alter results
- Missing or outdated Bun skips only Bun's cells (printing the reason and count); every other cell is required, and CI installs Bun
- Adding a bundler requires an adapter in `bundlers.mjs`. `runner.mjs` checks adapters against `@core-js/unplugin`'s named exports and `KNOWN_BUNDLERS`, and checks `SPLIT_DYNAMIC_LEG` against `isChunkLoaderBundler` (Rollup's split check runs separately). The `pre+post` leg list is maintained by hand (the plugin's set is private), guarded by `CELL_FLOOR`
- Rollup-family adapters in `bundlers.mjs` pass `strictWarn` so unresolved injected specifiers fail the build by name
- `id-flow` legs (`runIdFlow`, `idFlowForms` in `runner.mjs`) verify Vite's build and serve id streams against `tests/unplugin/unit.mjs` without executing browser output; the shapes (`html-proxy`, `worker_file`, `@vitejs/plugin-vue` blocks) are Vite-specific by construction, not missing coverage in other bundlers. Every body in `id-flow/` must use a feature nothing else there uses, so an injection names the id that carried it
- Keep `watch: null` on every Vite dev server created in this suite (see comment at `createServer` in `runner.mjs`)
- `runLeg` (and `trapExit` around `runIdFlow`) turns a `process.exit` called during the awaited work into a named failure. Farm also uses `NoopLogger` in `bundlers.mjs` instead of a hand-silenced `Logger`
- Farm does not resolve through an absolute `node_modules` symlink. If workspace links are absolute, Farm legs fail alone on `@core-js/pure` as if `exports` were broken; re-link them relatively by hand (`npm install` only rewrites links pointing outside the tree)
