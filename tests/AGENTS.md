# tests

## Target environment

Runners and Node-only tests use syntax and standard library features available in Node 20.19. Use a Node version supported by the locked `npm-run-all2` for composite commands such as `npm test`. Start zx runners through their npm scripts from the repository root for ambient globals such as `$`, `fs` and `glob`. The [bootstrap](../scripts/zxi.mjs) installs local dependencies when the runner has a `package.json`.

Compat probes run directly on the engine under test. QUnit sources use modern syntax and are transpiled for legacy engines. Pure tests and the helpers they import cannot assume modern built-ins are available globally. See [Style and standards](../CONTRIBUTING.md#style-and-standards).

## Map

| Directory | Command | Covers |
|---|---|---|
| `unit-global/`, `unit-pure/` | `npm run test-unit-node`, `test-unit-karma`, `test-unit-bun`, `test-unit-deno` | QUnit tests of public polyfill APIs, grouped by module |
| `unit-node/`, `unit-karma/`, `unit-bun/`, [unit-deno/](unit-deno/AGENTS.md), `unit-browser/` | the runners above | Node, Karma browsers, Bun, Deno and the static HTML pages |
| [saucelabs/](saucelabs/AGENTS.md) | `npm run test-saucelabs -- <URL of a branch directory> [commit]`, `test-saucelabs-runner` | the global and pure browser pages on Sauce Labs. CI serves the triggering commit's build through Sauce Connect. The runner tests run locally without a session |
| [workflows/](workflows/AGENTS.md) | `npm run test-workflows` | rules shared by GitHub Actions workflows |
| `compat/` | `npm run compat-node`, `compat-bun`, `compat-cloudflare`, `compat-deno`, `compat-gas`, `compat-hermes`, `compat-rhino` | runtime feature probes, with runners for individual engines and a browser page |
| `compat-data/`, `compat-tools/` | `npm run test-compat-data`, `test-compat-tools` | module and probe coverage, version data and the `core-js-compat` query API |
| `entries/` | `npm run test-entries` | public entry points and the modules each entry loads against the compat data |
| `type-definitions/` | `npm run test-type-definitions` | TypeScript declarations for `core-js-builder` and `core-js-compat` |
| `builder/` | `npm run test-builder` | `core-js-builder` |
| `promises/` | `npm run test-promises` | the Promises/A+ and ES6 promise conformance suites, in both flavors |
| `observables/` | `npm run test-observables` | the Observable proposal's conformance suite, in both flavors |
| `test262/` | `npm run test262` | selected tests from the official ECMAScript test suite |
| `eslint/` | `npm run test-eslint` | code and Markdown linting in `eslint.config.js` and `markdown.config.js` |
| `codespell/` | `npm run codespell -- [paths]` | spelling in the named paths or the whole repository |
| `publint/` | `npm run test-publint` | packaging metadata of every workspace package |
| `helpers/` | - | custom QUnit assertions, test helpers and environment constants |
| `wpt-url-resources/` | - | Web Platform Tests data used by `unit-global/web.url.js` and its pure counterpart |

After changing polyfills, QUnit sources or compat data, run `npm run prepare` to regenerate the QUnit indexes, pure copies and compat data. The entry, compat-data, compat-tools, builder, Promise and Observable suites also use these outputs. See the [commands for each suite](../CONTRIBUTING.md#testing).

After `prepare`, run `npm run bundle` before QUnit to rebuild the global and pure test bundles and the polyfill bundles. The `bundles/` directories are generated and gitignored. Node, Bun, Deno, the global browser page and Test262 load the regular polyfill bundle. Karma runs the global tests with both the regular and minified bundles.

CI runs the Node unit tests on Linux, Windows and macOS across a matrix of Node versions. The Windows Karma job includes IE11. The lint job installs `codespell`. The Sauce Labs runner has its own CI job. Locally, `npm test` includes the `check` group. Run Test262 separately with `npx run-s prepare bundle-package test262`.

## Rules

- Fit new coverage into the existing test structure. Before adding a test outside it, reconsider whether an existing suite and runner can cover the case. If an exception is still needed, ask the user before making the change.
- A test that exposes a bug is never deleted or retargeted.
- Cover all the behavior a fix touches, including boundaries, negative cases and forms that already passed.
- Derive assertions from the specification and the feature's public contract.
- Suites that run both in Node and in browsers must branch their `window`-dependent assertions on the environment.
- Compute a runner's summary after collection finishes. Account for every case exactly once and require a minimum number of actual comparisons. If a suite regenerates reference output, verify it in a separate run. Creating a missing reference during verification must fail.
