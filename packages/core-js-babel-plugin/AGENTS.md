# @core-js/babel-plugin

Babel 7 and 8 binding. Read the [provider contract](../core-js-polyfill-provider/AGENTS.md) for shared decisions, rendering and checks.

## Target environment

Build-time ESM for Node `^22.18.0 || >=24.11.0`. Keep `@core-js/compat` for version helpers and types imported by `index.d.ts`.

## Host contracts

### Plugin order

- Cover JS, JSX, TS, TSX and Flow in supported configurations. Preserve original bindings and register generated ones.
- In `index.js`, detect and apply together in `pre()` before types and patterns change. Use the provider's program scan for entries and `internals/detect-usage.js` for usages.
- Catch visible sibling output at `Program:exit`. If a sibling adds uses there and the same pass emits CommonJS, order the sibling before core-js and the module transform after it.
- Check [syntax dependencies](../core-js-polyfill-provider/agents/injection-and-rendering.md#syntax-dependencies) after lowering. Automatic coverage of separately bundled helpers outside the pass is deferred.
- Keep each file's binding context through successful `post()`. Release source paths and finalization type answers before reuse. Retain one idle context and let surplus contexts be collected.

### Insertion

Paths below start in `internals/`.

- `import-injector.js` owns imports, directives, names and scope registration. Use its scope bags for Babel 7 object maps and Babel 8 `referencesSet` / `uidsSet`. Other Babel AST operations belong in `babel-compat.js`.
- Convert provider nodes in `estree-to-babel.js`. Emit patterns with `destructure-emission-plan.js`, `destructure-emitter.js` and `synth-swap-emitter.js`.
- Clone with `rangePreservingTypes`. Remove pattern slots with `removePatternSlot`. Clone assignment targets with `cloneWriteTarget` to strip parentheses before invoking the builder.
- Remove redundant grouping during emission. Restore required `ParenthesizedExpression` nodes in `post()` after sibling exit hooks. Earlier insertion can break regenerator on `await` or `yield`.
- Pass the filename and explicit parse goal to `resolveModuleFormat`. Trust a declared script. Babel's default `module` goal proves nothing.

## Validation

- Babel 8 uses `npm run test-babel-plugin-fixtures` and `npm run test-babel-plugin-unit`.
- Babel 7 uses `npm run test-babel-plugin-fixtures-v7` and `npm run test-babel-plugin-unit-v7`. Prefer [fixture siblings](../../tests/transpiler-fixtures/AGENTS.md) for legitimate differences. Use `tests/babel-plugin-v7/skip.mjs` only as a last resort.
- Skip duplicate untransformed unit executions via `repeatsDefaultPass` in `tests/polyfill-provider/harness.mjs`. For per-pass reuse in `tests/transpiler-differential/realm-memo.mjs`, `REALM_MEMO=verify` reruns and compares hits, `REALM_MEMO=off` disables reuse.
- For behavior changes run bare `npm run test-transpiler-differential` and `npm run test-e2e-usage-pure` for import parity, bundled execution and stripped realms. The `babel` filter omits parity.
- For pipeline changes add `npm run test-transpiler-integration`. Follow the [final gates](../../tests/agents/transpiler-gates.md) for code changes.
- Normalize formatting and isolate manual comparisons in separate processes. Keep both emitters together in the differential harness.
