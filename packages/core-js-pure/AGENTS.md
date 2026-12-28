# core-js-pure

CommonJS ponyfills use the [same ES3 baseline and entry rules as core-js](../core-js/AGENTS.md).

## Sources

- Edit shared implementations and entries in `packages/core-js/`. Branch on `internals/is-pure` for a small difference. Use `override/` only where implementations diverge.
- An override replaces the file at the same relative path after copying. For example, `override/internals/export.js` becomes `internals/export.js`. Lint the rebuilt copy as well as checking the source.
- `npm run prepare` removes generated copies before rebuilding them. Keep new hand-written root files in the preserve list in `scripts/clean-and-copy.mjs`. Each flavor keeps its own instructions.
- When a module is deliberately empty here, give its aliases matching empty overrides. Check the relevant constructor, method and alias files before removing a stub.

## Semantics

- Preserve global built-ins even during detection, except for changes the project owner has explicitly approved.
- The `__core-js_shared__` store installed by `internals/shared-store.js` is intentional.
- Check exports with the native missing or broken as well as present. Empty overrides such as the TypedArray implementations do not provide a replacement on a host that lacks the feature.
- Factory-created functions need not preserve `.name`. Constructor wrappers try to preserve arity where the engine permits it. See `override/internals/export.js` and `override/internals/make-built-in.js`.
- Verify public imports with [the pure tests](../../tests/unit-pure/AGENTS.md) and `npm run test-entries` after rebuilding.
