# Global unit tests

QUnit tests exercise the installed built-ins. These conventions also govern [pure tests](../unit-pure/AGENTS.md).

- Use modern syntax supported by the root Babel config. The same test bundles run on Node, Bun, Deno and legacy browsers. Follow [the rebuild steps](../AGENTS.md#before-running) before running them.
- Use one `.js` file per module. Only names starting with `es.`, `esnext.`, `web.` or `helpers.` enter the generated `index.js`. Rebuild it with `npm run prepare` after adding or renaming files.
- Start method tests with shape assertions for callability, arity, name, native appearance and enumerability. Then assert behavior against the specification, including failures.
- Use the assertions in `tests/helpers/qunit-helpers.js`, fixture builders in `tests/helpers/helpers.js` and shared engine flags in `tests/helpers/constants.js`. Helpers also serve pure tests, so keep them free of modern built-in assumptions.
- Verify that the changed path actually ran. A working native can mask a polyfill defect. Check the relevant engine or a controlled environment with the native absent or broken.
- The Node runner in `tests/unit-node/runner.mjs` also loads `animation-frame.mjs` and `structured-clone.mjs`. Its global QUnit runs use the package alone and the package followed by the regular bundle. Use the [browser runners](../unit-karma/AGENTS.md) to check the bundles separately.
