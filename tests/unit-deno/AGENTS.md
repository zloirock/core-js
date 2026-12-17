# Deno unit tests

Follow the [bundle prerequisites](../AGENTS.md#before-running) and run `npm run test-unit-deno`. Feature assertions belong in the global and pure suites.

- Node orchestrates three Deno processes for global modules, the global bundle and the pure bundle. Keep `runtime-guard.js` on each invocation.
- Use the QUnit installation provided by the zx bootstrap. Keep Deno from creating a separate configuration or lockfile.
- Report a skip only if Deno is absent. A failure from an installed runtime must fail the command. CI installs stable Deno.
