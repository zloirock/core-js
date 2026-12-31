# Contributing

Contributions are always welcome. Feel free to ask [**@zloirock**](https://github.com/zloirock) if you have some questions.

## I want to help with code, but I don't know how

There are always some ["help wanted" issues](https://github.com/zloirock/core-js/issues?q=is%3Aissue+is%3Aopen+sort%3Aupdated-desc+label%3A%22help+wanted%22). You can look at them first. Sure, other help is also required - you could ask [**@zloirock**](https://github.com/zloirock) about it or open issues if you have some ideas.

## How to add a new polyfill

- The polyfill implementation should be added to the [`packages/core-js/modules`](./packages/core-js/modules) directory.
- The polyfill should properly work on all [supported engines](./docs/web/docs/engines.md) - the baseline is engines with at least IE11-level JavaScript features, approximately ES5 with some additions. If in some engines it cannot be implemented (for example, it strictly requires more modern ES or unavailable platform features), it should not break any other `core-js` features or application in any way.
- Avoid possible observation / breakage of polyfills via patching built-ins at runtime: cache all global built-ins in the polyfills code and don't call prototype methods from instances.
- Shared helpers should be added to the [`packages/core-js/internals`](./packages/core-js/internals) directory. Reuse already existing helpers.
- Avoid direct import from `/modules/` path in `/internals|modules/` since it will break optimizations via Babel / `swc`. Specify such dependencies with comments like `// @dependency: es.string.iterator` directly in your module, they will be automatically added to entries, and use something like [`internals/get-built-in`](./packages/core-js/internals/get-built-in.js) helpers.
- To export the polyfill, in all common cases use the [`internals/export`](./packages/core-js/internals/export.js) helper. Use something else only if this helper is not applicable - for example, if you want to polyfill accessors.
- If the code of the pure version implementation should significantly differ from the global version (*that's not a frequent situation, in most cases [`internals/is-pure`](./packages/core-js/internals/is-pure.js) constant is enough*), you can add it to [`packages/core-js-pure/override`](./packages/core-js-pure/override) directory. The rest of `@core-js/pure` will be copied from the `core-js` package.
- Add the feature detection of the polyfill to [`tests/compat/tests.js`](./tests/compat/tests.js), add the compatibility data to [`packages/core-js-compat/src/data.mjs`](./packages/core-js-compat/src/data.mjs) (this data is also used for getting the default list of polyfills at bundling and generation indexes), how to do it [see below](#how-to-update-core-jscompat-data).
- Add it to entries definitions, see [`scripts/build-entries-and-types/entries-definitions.mjs`](scripts/build-entries-and-types/entries-definitions.mjs).
- Add the built-in to [`packages/core-js-compat/src/built-in-definitions.mjs`](./packages/core-js-compat/src/built-in-definitions.mjs), otherwise the injection plugins will never inject it, and, if the feature has a return type worth inferring, to [`packages/core-js-compat/src/known-built-in-return-types.mjs`](./packages/core-js-compat/src/known-built-in-return-types.mjs).
- Register the new built-in in [`tests/eslint/eslint.config.js`](./tests/eslint/eslint.config.js), so that the rules about unpolyfilled built-ins know it exists.
- Add TypeScript definitions for both versions, [see below](#typescript-type-definitions), and bind them to the module with a `// @types:` comment - `npm run types-coverage` requires it or the explicit `// @no-types` opt-out.
- Add unit tests to [`tests/unit-global`](./tests/unit-global) and [`tests/unit-pure`](./tests/unit-pure).
- Add tests of entry points to [`tests/entries/unit.mjs`](./tests/entries/unit.mjs).
- Regenerate the shared transpiler fixtures where the new entry changes their output, in runner order: `OVERWRITE=1 npm run test-babel-plugin-fixtures`, `OVERWRITE=1 npm run test-babel-plugin-fixtures-v7`, then `OVERWRITE=1 npm run test-unplugin-fixtures`.
- Make sure that you are following [our coding style](#style-and-standards) and [all tests](#testing) pass.
- Document it in [site documentation](./docs/web/docs/), list the new page in [`docs/web/docs/menu.json`](./docs/web/docs/menu.json) - a page missing from it is reachable only by its URL - add the feature to the list in [README.md](./README.md), and describe the change in [CHANGELOG.md](./CHANGELOG.md).

[A simple example of adding a new polyfill.](https://github.com/zloirock/core-js/pull/1294/files)

<a id="h-how-to-update-core-js-compat-data"></a>

## How to update `@core-js/compat` data

For updating `@core-js/compat` data:

- If you want to add new data for a browser, run `tests/compat/index.html` in this browser (tests and results for the actual release are available at [`http://zloirock.github.io/core-js/master/compat`](http://zloirock.github.io/core-js/master/compat)) and you will see what `core-js` modules are required for this browser.

![compat-table](https://user-images.githubusercontent.com/2213682/217452234-ccdcfc5a-c7d3-40d1-ab3f-86902315b8c3.png)

- If you want to add new data for NodeJS, run `npm run compat-node` with the installed required NodeJS version and you will see the results in the console. Use `npm run compat-node json` if you want to get the result as JSON.
- For Cloudflare Workers, install the latest [workerd](https://github.com/cloudflare/workerd) on your `PATH` and run `npm run compat-cloudflare` or `npm run -s compat-cloudflare -- json`. The runner uses the compatibility date reported by `workerd --version` and the default flags. No Cloudflare account is required.
  - `npm run check-mapping` reports when the latest npm release of `workerd` uses a newer V8 than the single ECMAScript mapping in `ChromeToCloudflare`. Run `npm run compat-cloudflare` before updating that row.
  - For Web APIs, record the [compatibility date](https://developers.cloudflare.com/workers/configuration/compatibility-flags/) when each feature passes by default as `YYYY.M.D` (e.g. `'2023.7.1'`). Use `true` for features that pass regardless of the date. The runner checks only the latest defaults.
- If you want to add new data for Deno, run `npm run compat-deno` with the installed required Deno version and you will see the results in the console. Use `npm run compat-deno json` if you want to get the result as JSON.
- If you want to add new data for Bun, run `npm run compat-bun` with the installed required Bun version and you will see the results in the console.
- For Google Apps Script, [set up the CLI](./tests/compat/gas-adapter.mjs) and run `npm run compat-gas -- update` initially and whenever the probes change. Repeat with `npm run compat-gas` or `npm run -s compat-gas -- json`. You can also [run the probes in Google Sheets](./tests/compat/gas-runner.gs).
  - Before a release, set `ChromeToGas` to the lowest matching Chrome version reported by the CLI. If none matches, inspect the ES differences. Check Web APIs separately and use `true` for those that pass.
- If you want to add new data for Rhino, pass the JAR paths to `npm run compat-rhino`. For Rhino 1.9.3, run `npm run compat-rhino -- rhino-1.9.3.jar rhino-tools-1.9.3.jar rhino-xml-1.9.3.jar`. For Rhino 1.9.2, run `npm run compat-rhino -- rhino-all-1.9.2.jar`.
- If you want to add new data for Hermes (incl. shipped with React Native), run `npm run compat-hermes YOUR_PATH_TO_HERMES` and you will see the results in the console.
- After getting this data, add it to [`packages/core-js-compat/src/data.mjs`](./packages/core-js-compat/src/data.mjs).
- If you want to add a new mapping (for example, to add a new iOS Safari version based on Safari or NodeJS based on Chrome), add it to [`packages/core-js-compat/src/mapping.mjs`](./packages/core-js-compat/src/mapping.mjs).

engine            | how to run tests | base data inherits from    | mandatory check  | mapping for a new version
---               | ---              | ---                        | ---              | ---
`android`         | browser runner   | `chrome`, `chrome-android` |                  |
`bun`             | bun runner       | `safari` (only ES)         | required         |
`chrome`          | browser runner   |                            | required         |
`chrome-android`  | browser runner   | `chrome`                   |                  |
`cloudflare`      | workerd runner   | `chrome` (only ES)         | non-ES features  | required
`deno`            | deno runner      | `chrome` (only ES)         | non-ES features  | required
`edge`            | browser runner   | `ie`, `chrome`             | required (<= 18) |
`electron`        | browser runner   | `chrome`                   |                  | required
`firefox`         | browser runner   |                            | required         |
`firefox-android` | browser runner   | `firefox`                  |                  |
`gas`             | GAS runner       | `chrome` (only ES)         | non-ES features  | required
`hermes`          | hermes runner    |                            | required         |
`ie`              | browser runner   |                            | required         |
`ios`             | browser runner   | `safari`                   |                  | if inconsistent (!= `safari`)
`ladybird`        | browser runner   |                            | required         |
`node`            | node runner      | `chrome` (only ES)         | non-ES features  | required
`opera`           | browser runner   | `chrome`                   |                  | if inconsistent (!= `chrome` - 17)
`opera-android`   | browser runner   | `opera`, `chrome-android`  |                  | required
`quest`           | browser runner   | `chrome-android`           |                  | required
`react-native`    | hermes runner    | `hermes`                   | required         |
`rhino`           | rhino runner     |                            | required         |
`safari`          | browser runner   |                            | required         |
`samsung`         | browser runner   | `chrome-android`           |                  | required
`yandex-android`  | browser runner   | `chrome-android`           |                  | required

If you have no access to all required browsers / versions of browsers, use [Sauce Labs](https://saucelabs.com/), [BrowserStack](https://www.browserstack.com/) or [Cloud Browser](https://ieonchrome.com/).

## How to update the Unicode data of the `URL` polyfill

The `URL` polyfill validates domains against tables generated from the [Unicode Character Database](https://www.unicode.org/ucd/). After a release of a new Unicode version:

- Set the new version in [`scripts/build-url-idna-data.mjs`](./scripts/build-url-idna-data.mjs) and run `npm run build-url-idna-data`: it rebuilds [`packages/core-js/internals/url-idna-data.js`](./packages/core-js/internals/url-idna-data.js) and stops if the new data breaks an assumption of the polyfill.
- Compare the manual mapping rules in [`packages/core-js/internals/url-domain-to-ascii.js`](./packages/core-js/internals/url-domain-to-ascii.js) with the new [IDNA mapping table](https://www.unicode.org/reports/tr46/#IDNA_Mapping_Table).
- Update the [Web Platform Tests resources](./tests/wpt-url-resources) to a revision with the tests of this Unicode version.

## TypeScript type definitions

- TypeScript definitions should be added to the [`packages/core-js-types/src/base`](./packages/core-js-types/src/base) directory.
- Our type definitions are built on top of ES6. If any related type is missing in ES6, it must be added to the [`packages/core-js-types/src/base/core-js-types`](./packages/core-js-types/src/base/core-js-types) directory and imported via triple-slash directives in your type definition file.
- Place your type definition into the folder that matches its kind ([`packages/core-js-types/src/base/proposals`](./packages/core-js-types/src/base/proposals), [`packages/core-js-types/src/base/web`](./packages/core-js-types/src/base/web)).
- Type definitions for the pure version are either generated from the global version types or created manually in the [`packages/core-js-types/src/base/pure`](./packages/core-js-types/src/base/pure) folder. Type build rules for the pure version can be modified using the `@type-options` directive:
  - `no-extends` – do not extend the base type when adding a prefix to the type/interface
  - `no-prefix` – do not add a prefix to the type/interface name
  - `no-constructor` – use it when the type has no constructor (for example, `Math`)
  - `export-base-constructor` – export the base type’s constructor instead of the prefixed one
  - `no-export` – do not export this type
  - `no-redefine` – do not redefine the type’s constructor
  - `prefix-return-type` – add a prefix to the return type
- All type definitions must be covered by TSC tests. Add them to the [`tests/type-definitions`](./tests/type-definitions) directory.
- To build the types, run the command:
  ```sh
  npm run build-types
  ```
- To test the types, run the command:
  ```sh
  npm run test-type-definitions-all
  ```
- To run the fast subset of the types test, run the command:
  ```sh
  npm run test-type-definitions
  ```

## Style and standards

The coding style should follow our [`eslint.config.js`](./tests/eslint/eslint.config.js). You can test it by calling [`npm run lint`](#testing), which also spell-checks the sources. Different places have different syntax and standard library limitations:
- Polyfill implementations should use only ES5 syntax, they should not use other polyfills from the global scope. Beyond ES5, they may rely on the additions of the baseline - basic `WeakMap`, basic `Map` and `Set`, the `%TypedArray%` / `ArrayBuffer` / `DataView` constructors, and a way of setting a prototype - for internal use only.
- Unit tests should use the modern syntax with our [minimalistic Babel config](./babel.config.js). Unit tests for the pure version should not use any modern standard library features.
- Tools, scripts and tests, performed in NodeJS, should use only the syntax and the standard library available in NodeJS ^22.18.0 || >=24.11.0.

File names should be in kebab-case. Names of polyfill modules should follow the naming convention `namespace.subnamespace-where-required.feature-name`, for example, `es.set.intersection`. The top-level namespace should be `es` for stable ECMAScript features, `esnext` for ECMAScript proposals and `web` for other web standards.

## Testing

Before testing, you should prepare the monorepo and install dependencies:
```sh
npm run prepare-monorepo
```
You can run most tests with
```sh
npm t
```
You can run parts of the test case separately:
- Linting, the spelling check included:
  ```sh
  npm run lint
  ```
  The spelling check is [`codespell`](https://github.com/codespell-project/codespell), a Python package rather than a dependency of this repository, so install it separately - without it that step is skipped locally, while CI has it and fails on what it finds:
  ```sh
  pip install codespell
  ```
  It can be run on its own, optionally scoped to the files you changed:
  ```sh
  npm run codespell -- path/to/changed-file.js
  ```
- Unit test case in Karma (modern Chromium, Firefox, WebKit (Playwright), IE11 and Ladybird (if available)); the test bundles are built by the script itself, `bundle-package` provides the `core-js-bundle` legs:
  ```sh
  npx run-s prepare bundle-package test-unit-karma
  ```
- Unit test case in NodeJS:
  ```sh
  npx run-s prepare bundle-package test-unit-node
  ```
- Unit test case in Bun:
  ```sh
  npx run-s prepare bundle-package test-unit-bun
  ```
- End-to-end `usage-pure` transpiler tests (polyfilled code at runtime after the babel-plugin / unplugin transformations; the script builds its own bundles). In NodeJS (also part of `test-transpiling`):
  ```sh
  npx run-s prepare test-e2e-usage-pure
  ```
  In Karma (real browsers):
  ```sh
  npx run-s prepare test-e2e-usage-pure-karma
  ```
- Unit test case in Deno (skipped if Deno is not installed):
  ```sh
  npx run-s prepare bundle-package test-unit-deno
  ```
- Unit browser pages in the [Sauce Labs](https://saucelabs.com/) browsers that CI lacks: Safari on macOS and in the iOS simulator, and older versions of Chrome, Edge, Firefox, and the Android emulator. CI serves the triggering commit's build artifact through Sauce Connect. If a bundle fails before reporting its commit, the affected page fails with its QUnit results and CI continues testing the remaining pages and browsers. To run the suite manually against GitHub Pages, set `SAUCE_USERNAME` and `SAUCE_ACCESS_KEY` and use an HTTP URL: Firefox before 27 cannot negotiate the GitHub Pages CDN's TLS versions, so Pages must allow HTTP (disable **Enforce HTTPS**):
  ```sh
  npm run test-saucelabs -- <HTTP URL of a branch directory on GitHub Pages> [full commit SHA]
  ```
  On GitHub Pages, if you provide a full commit SHA, the runner checks the deployed `commit.txt` before and after testing. A missing or changed marker produces a warning, not a failed run: concurrent Pages deployments can replace it. Each browser also reports the commit appended to the bundles it executed: a mismatch stops the whole run with the expected and observed commits in the error. No further platforms, pages or retries start, and open sessions are closed. Bundles without that marker produce a warning. To test a much wider matrix built from the Sauce Labs catalog, one configuration per browser version, add `--all`; a value such as `--all=false` is an error. The runner reads the concurrency limit of the account from the Sauce Labs API and starts no more sessions in parallel; the full run uses simulators, not real devices.
- [Test262](https://github.com/tc39/test262) test case (it's not included in the default tests):
  ```sh
  npx run-s prepare bundle-package test262
  ```
  The runner first checks its filters and failure exit status, then runs the selected built-in tests recursively.
  Known failures are excluded by exact path in [`tests/test262/expected-failures.js`](tests/test262/expected-failures.js), with reasons; review this list when updating Test262 or the supported Node versions.
  Any remaining failure makes the command fail. To run just the runner's regression tests:
  ```sh
  npm run zxi time cd tests/test262/tests.mjs
  ```
  To narrow a run, pass paths relative to `tests/test262`, for example `npm run test262 -- 'node_modules/test262/test/built-ins/Uint8Array/**/*.js'`. Each path or pattern must match a test file before exclusions are applied.
- [Promises/A+](https://github.com/promises-aplus/promises-tests) and [ES6 `Promise`](https://github.com/promises-es6/promises-es6) test cases:
  ```sh
  npx run-s prepare test-promises
  ```
- CommonJS entry points tests:
  ```sh
  npx run-s prepare test-entries
  ```
- `@core-js/compat` tools tests:
  ```sh
  npx run-s prepare test-compat-tools
  ```
- `@core-js/service` and standalone container tests:
  ```sh
  npx run-s prepare test-service
  RUN_SERVICE_DOCKER_TEST=1 npm run test-service # include the image build and smoke test with Docker
  ```

- `@core-js/builder` tests:
  ```sh
  npx run-s prepare test-builder
  ```
- `@core-js/compat` data tests:
  ```sh
  npx run-s prepare test-compat-data
  ```
- Transpiler plugins (`@core-js/babel-plugin`, `@core-js/unplugin`, `@core-js/polyfill-provider`) — shared fixture tests, cross-parser resolver, differential oracle and real-bundler integration:
  ```sh
  npm run test-transpiling
  ```
  This is a composite of the individual runners below (run them separately to narrow down a failure):
  ```sh
  npm run test-polyfill-provider         # cross-parser type-resolver and detection tests
  npm run test-babel-plugin-fixtures     # babel-plugin shared transpiler fixtures (@babel/core@8, default)
  npm run test-babel-plugin-unit         # babel-plugin internals (unit)
  npm run test-babel-plugin-fixtures-v7  # babel-plugin fixtures against @babel/core@7 (skip list in tests/babel-plugin-v7/skip.mjs)
  npm run test-babel-plugin-unit-v7      # babel-plugin internals unit against @babel/core@7
  npm run test-unplugin-fixtures         # unplugin shared transpiler fixtures
  npm run test-unplugin-unit             # unplugin internals (unit)
  npm run test-unplugin-roundtrip        # parse, print and reparse the unchanged fixture inputs
  npm run test-e2e-usage-pure            # end-to-end usage-pure bundles in NodeJS (builds them first; Karma leg is separate)
  npm run test-transpiler-differential   # generated corpus: 3-way native == babel == unplugin + import-set parity + stripped-realm oracle; scope it with `pure` and/or `babel` / `unplugin`
  npm run test-transpiler-integration    # every supported bundler across methods and phases, runtime-verified
  ```
- Transpiler performance gates — complexity-class bounds over real packages and synthetic worst-case shapes. Measured by the clock, so they are not a part of the composite above and get a CI job of their own:
  ```sh
  npm run test-transpiler-perf
  ```
- Real-library end-to-end suite — real third-party libraries (`tests/e2e-libs/libraries.mjs`, with selected packages built from TypeScript sources) bundled with Rollup, down-compiled to ES5 with Babel, polyfilled through `@core-js/babel-plugin` (reference snapshots) and `@core-js/unplugin` (phase delta snapshots), and run in Node and browsers (Chromium, Firefox, WebKit, plus real IE11 on CI or where installed). Heavy, so it is outside `npm test` and runs in its own CI job:
  ```sh
  npm run test-e2e-libs                # full chain: check-exercise -> runtime -> karma
  npm run test-e2e-libs-check-exercise # suite self-tests + every exercise raw (no bundler, no polyfills)
  npm run test-e2e-libs-runtime        # build every matrix cell: gates, snapshot, Node realms, ES5 UMD + HTML page
                                       # (OVERWRITE=1 rewrites baselines and exits nonzero; rerun without it to verify)
  npm run test-e2e-libs-karma-run      # run the generated pages in browsers; needs `runtime` to have written them
  ```
  The three inner runners each take a library name to narrow on (and `test-e2e-libs-check-exercise` also accepts an exercise path), as in `npm run test-e2e-libs-runtime three`.
- [`publint`](https://publint.dev/) checks of the packages:
  ```sh
  npx run-s prepare bundle-package test-publint
  ```
- Checks for V8 protectors invalidation, unused modules, outdated `@core-js/compat` data mapping and outdated dependencies (they only print reports, the last two require network access):
  ```sh
  npx run-s prepare check
  ```
- If you want to run tests in a certain browser, at first, you should build packages and test bundles:
  ```sh
  npx run-s prepare bundle
  ```
- For running the global version of the unit test case, use this file:
  ```sh
  tests/unit-browser/global.html
  ```
- For running the pure version of the unit test case, use this file:
  ```sh
  tests/unit-browser/pure.html
  ```
