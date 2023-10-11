# Pure unit tests

Read the [shared QUnit conventions](../unit-global/AGENTS.md). Modern syntax is transpiled, but pure tests and their helpers cannot rely on modern built-ins being available globally.

- Import the public entry from `core-js-pure`. For example, `import at from '@core-js/pure/es/array/at'` gives a receiver-first function called as `at([1, 2, 3], -1)`.
- Mirror the global behavioral assertions where the feature has a pure implementation. Check the [overrides](../../packages/core-js-pure/AGENTS.md#semantics) before assuming a native feature gets a pure replacement.
- Assert descriptors only on actual exported members. Check names only where preserved. Omit `assert.looksNative` for ponyfills.
- Keep iteration helper coverage in the `helpers.*` tests here.
