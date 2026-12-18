# Tests

## Target environment

Node runners follow the [tooling baseline](../AGENTS.md#target-environment). Use the root npm commands so the [zx bootstrap](../scripts/AGENTS.md#target-environment) supplies dependencies and globals. Compat probes run directly on each engine. Babel transpiles QUnit sources, but the pure tests and shared helpers cannot assume modern built-ins.

Child processes spawned by a runner do not inherit `zx` globals: keep clean-realm children on plain `node` (importing `zx/globals` alone patches `process.cwd` and `process.chdir`), pass `--import zx/globals` when a child needs the globals, or run it through `zx/cli` if it also uses `require`, `__filename` or `__dirname`.

## Map

Run the named scripts with `npm run` from the repository root.

| Directory | Script | Coverage |
|---|---|---|
| [unit-global/](unit-global/AGENTS.md), [unit-pure/](unit-pure/AGENTS.md) | `test-unit-node`, `test-unit-karma`, `test-unit-bun`, `test-unit-deno` | QUnit public API tests by module |
| `unit-node/`, [unit-karma/](unit-karma/AGENTS.md), `unit-bun/`, [unit-deno/](unit-deno/AGENTS.md), `unit-browser/` | as above | Host runners and static browser pages |
| [saucelabs/](saucelabs/AGENTS.md) | `test-saucelabs -- <branch directory URL> [commit]`, `test-saucelabs-runner` | Global and pure pages on Sauce Labs, or local runner tests without sessions |
| [compat/](compat/AGENTS.md) | `compat-node`, `compat-bun`, `compat-cloudflare`, `compat-deno`, `compat-gas`, `compat-hermes`, `compat-rhino` | Engine probes, also available in a browser |
| `compat-data/`, `compat-tools/` | `test-compat-data`, `test-compat-tools` | Probe and version coverage, compat queries |
| `entries/` | `test-entries` | Entry contents and exports |
| [type-definitions/](type-definitions/AGENTS.md) | `test-type-definitions` | Builder and compat declarations |
| `builder/` | `test-builder` | Custom bundles and imports |
| `promises/`, `observables/` | `test-promises`, `test-observables` | Promise and Observable conformance in both flavors |
| [test262/](test262/AGENTS.md) | `test262` | Selected ECMAScript conformance tests |
| [eslint/](eslint/AGENTS.md), `codespell/` | `test-eslint`, `codespell -- [paths]` | Code, Markdown and spelling |
| `publint/` | `test-publint` | Workspace packages |
| [workflows/](workflows/AGENTS.md) | `test-workflows` | GitHub Actions rules |
| [agents-md/](agents-md/AGENTS.md) | `test-agents-md` | Instruction size, pointers and npm exclusions |
| `helpers/`, `wpt-url-resources/` | via QUnit | Assertions, builders, environment flags and URL test data |

## Before running

- `npm run prepare` regenerates suite indexes, pure copies and compat data. It **clears test bundles**. Run it after changes to polyfills, entries, compat data or test discovery.
- Unit runners consume prebuilt bundles. Run `npm run bundle` after preparation or changes to QUnit sources. For example, `npx run-s prepare bundle test-unit-node`.
- Entries, compat, builder, Promise and Observable tests use prepared inputs. Test262 and publint also need `npm run bundle-package`. See [testing](../CONTRIBUTING.md#testing).
- Before comparing CI and local results, read `agents/ci-and-local-runs.md`. A single failing matrix cell is a failure.

## Rules

- Use the existing test structure. Ask before adding coverage outside it.
- Cover the full behavior affected by a fix, including negative cases, boundaries and forms that already passed. Derive assertions from the specification and public contract.
- Guard browser-only assertions in suites that also run outside browsers.
- Account for every collected case once after collection finishes. Fail the process for failed rows and check for silent skips. Avoid hard-coded corpus sizes because focused runs can legitimately be smaller.
- Verify regenerated reference output in a separate run. Creating a missing baseline during verification must fail.
- Report cleanup errors separately so they cannot mask the verdict. Stop if a prerequisite cleanup fails and the next step would read stale output.
