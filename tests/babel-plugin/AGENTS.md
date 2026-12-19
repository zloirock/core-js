# Babel plugin tests

Use the Node tooling baseline and commands in [the test map](../AGENTS.md). The [Babel binding](../../packages/core-js-babel-plugin/AGENTS.md) and [fixture rules](../transpiler-fixtures/AGENTS.md) cover both Babel versions.

- Register shared unit suites in `SUITES` in `unit.mjs`. Reserve `DEFAULT_ONLY_SUITES` for checks independent of the selected Babel installation. The runner rejects duplicates and unlisted suite files.
- Keep the Babel 7 launchers in `tests/babel-plugin-v7/` on the shared runners. Load Babel through the selected workspace. Run `npm run build-types` before `npm run test-babel-plugin-unit`. This default pass checks recorded TypeScript scenarios through the [provider harness](../polyfill-provider/AGENTS.md).
- Keep OS-dependent checks in `unit-os.mjs`. CI runs that subset on systems without a full Babel unit pass.
- Before changing fixture collection, options or comparison, check both fixture runners and unplugin. Changes to `fixture-shards.mjs` also affect provider tests and `tests/e2e-libs/`.
