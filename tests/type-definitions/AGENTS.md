# TypeScript declaration tests

Run `npm run test-type-definitions`. The zx bootstrap installs the compiler here. `runner.mjs` invokes `tsc` with strict checking and no emit.

- `builder.ts` checks [core-js-builder](../../packages/core-js-builder/AGENTS.md). `compat.ts` checks [core-js-compat](../../packages/core-js-compat/AGENTS.md), including its subpath imports.
- Edit the packages' hand-written declarations alongside API changes. Assert return types through assignment and mark intentional errors with `// @ts-expect-error`. A bare successful call alone cannot catch an accidental `any`.
