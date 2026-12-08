# e2e-usage-pure

Runtime oracle for `usage-pure`: sources are transformed, bundled to ES5, and executed. A runtime fail-before / pass-after here is primary evidence for a fix; a fixture diff is secondary.

## Target environment

Modern JS and TS compiled to ES5 (`mode: 'full'`, `targets: 'IE 11, Chrome>=38, Safari>=7.1, FF>=15'`, checked with `assertES5` in `scripts/assert-es5.mjs`).

- `npm run test-e2e-usage-pure` - rebuilds the bundles (`babel`, `unplugin-pre`, `unplugin-pre-post`, `unplugin-post`) and runs `tests/unit-node/e2e-usage-pure.mjs` (index check via `tests/unit-node/index-generation.mjs`, full-env Node QUnit legs, and stripped-realm legs)
- `npm run test-e2e-usage-pure-karma` - rebuilds and runs only `babel` and `unplugin-pre-post` in browsers (`tests/karma/e2e-usage-pure.mjs`). Browser floor is IE11 (`window` present; `WeakSet`, `WeakRef`, `Promise`, `Symbol` absent), so a `window`-present arm may not assume modern host built-ins unless ponyfilled
- `test-e2e-usage-pure-node` and `test-e2e-usage-pure-karma-run` reuse prebuilt bundles under `tests/bundles/`
- Single `unplugin-pre` and `unplugin-post` run only in full-env Node; neither Karma nor any stripped-realm leg loads them (see `tests/unit-node/e2e-usage-pure.mjs`). Phase flags `E2E_POST_LOWERED` and `E2E_DETECT_LOWERED` are defined in `scripts/bundle-tests/webpack.usage-pure-unplugin-base.mjs`

## Layout

- `*.js`, `*.ts` (root, matching `/^[a-z]/`) - sorted into gitignored `index.js` with explicit extensions by `generateTestsIndex` (`exportCore: false`, via `scripts/bundle-tests/bundle-e2e-usage-pure.mjs`); `aa-*` run early, `zz-realm-still-stripped.js` runs last
- `helpers/` - non-test modules (`window-without-self-host.js`, `test-unless-detect-lowered.js`, and `export-*.js` fixture sources), kept out of root so `generateTestsIndex` omits them
- `unbacked-window-host.cjs`, `unbacked-global-host.cjs`, `destructuring-top-level-this-host.cjs` - CommonJS hosts (`sourceType: 'script'`) rigging realm slots or top-level `this` outside a caller's mutation census. `tests/transpiler-differential` imports the first two directly and tracks them in `cache-machinery.mjs`, so edits affect both suites
- `mutation-cases/` - static and call-host mutation modules imported by the corresponding root mutation modules
- External configs and helpers: `scripts/bundle-tests/webpack.usage-pure-*.{js,mjs}`, `tests/unit-node/stripped-realm.mjs`, and `tests/helpers/restore-property.cjs`

## Rules

- **Syntactic form axis.** Key new tests on syntactic form, not polyfill name; legacy polyfill-named files are not the axis to extend. For statics, globals and global proxies, stop at `Statics and globals: realistic spellings only` in `packages/core-js-polyfill-provider/AGENTS.md`
- **Realm setup over env branching.** Synthesize the realm shape around the read via `helpers/window-without-self-host.js` or the unbacked `.cjs` hosts instead of branching on `window`, since an env-branched `window`-present arm never runs in single `unplugin-pre` or `unplugin-post`. Branch (including side-effect counters) only for what cannot be synthesized, keeping the absent-host arm; real browser hosts still require Karma
- **TypeScript modules.** `.ts` files exercise typed-AST decisions in the phases that run before type stripping (all bundles execute JS after stripping, and single `unplugin-post` detects on already-lowered code). Do not assert `pre`-only type folds erased before `post` (such as lowered enum-spelled keys) unless the result holds in every leg; lock those in fixtures
- **Mutation modules.** Keep mutation tests in their own modules by channel (mutated statics, global-object slot writes, load-time slot writes, pure-import channel), separate from clean tests of the same name. Exact per-file read/write deoptimization semantics live in `packages/core-js-polyfill-provider/AGENTS.md` (`Statics and globals: realistic spellings only` and the opt-out rule in `Canon owners and dialect rules`). Restore descriptors via `tests/helpers/restore-property.cjs` so cleanup adds no write to the test module
- **Shared bundle realm.** One realm serves every module, so a sibling's import can decorate a pure constructor even in stripped legs or behind `aa-` prefixes. Keep all source forms and runtime assertions here, including forms that require a whole constructor entry; additionally prove standalone whole-entry sufficiency with an `isolated: true` differential row (failing when narrowed to the constructor entry, without a masking read) plus exact fixture imports
- **TypedArrays.** TypedArrays have empty overrides in `@core-js/pure` (`packages/core-js-pure/AGENTS.md`) and need no coverage here
- **`.name` and `.length`.** Factory-produced functions (`"Wrapper"`, bound helpers, dispatchers `""`) do not preserve `.name`, nor do wrapped constructors preserve `.length` (known limits, not defects). Assert `.name` only on plain named statics via environment-gated `assert.name` (`tests/helpers/qunit-helpers.js`); elsewhere assert behavior (return values, short-circuits, side-effect counters)
- **Built-in save/restore.** Save and restore patched built-ins with `Object.getOwnPropertyDescriptor` / `Object.defineProperty`, never `key in obj` plus a member read (pure rewrites both and can install a ponyfill into a previously absent slot for later tests)

## Stripped realms

- `tests/unit-node/stripped-realm.mjs` runs `babel` and `unplugin-pre-post` (with and without `--window` stubs) inside a bare `node:vm` realm to catch vacuous tests; Karma still covers real browser APIs and old partial-native hosts
- What may be stripped is decided by pairing rather than per feature in `tests/transpiler-differential/strip-manifest.mjs`, whose comments document the paired sets, the extra static strips, and why `Symbol` stays
- `zz-realm-still-stripped.js` runs `checkStrippedRealm()` last to verify the manifest stayed stripped. Verify realm-sensitive changes across the Node versions CI runs
