# @core-js/pure

The pure / ponyfill flavor exposes features as module exports. See [Semantics](#semantics) for the limits of global isolation.

## Target environment

Same baseline as `core-js`: engines about IE11, ES5 syntax plus the runtime additions listed in `packages/core-js/AGENTS.md`.

## What is hand-written here

- The hand-written files are `override/`, `README.md`, `package.tpl.json`, `.npmignore`, this guide and any guides under `agents/`.
- During `npm run prepare`, `scripts/clean.mjs` removes everything outside its preserve list. Add any new hand-written root file to that list or it will disappear on the next run.
- The list also preserves `package.json`. The [entry generator](../../scripts/build-entries-and-types/AGENTS.md) rebuilds it from this package's `package.tpl.json` with the generated `exports` field.
- `scripts/copy.mjs` copies the runtime and entries from `packages/core-js`, applies `override/` and copies `LICENSE` from the repository root.

`override/` mirrors the paths it replaces: `override/internals/x.js` overwrites the copied `internals/x.js` after the copy step, `override/modules/y.js` overwrites `modules/y.js`.

An override is the heavy instrument, and not the first one to reach for. When a shared module only needs to behave differently in the pure flavor, it branches on the `internals/is-pure` constant in place - dozens of modules do - and the whole file stays shared. Write an override only when the two implementations genuinely diverge.

## Semantics

- Preserve global built-ins even during feature detection. The accepted exceptions are `__core-js_shared__`, properties keyed by well-known symbols (`@@toStringTag` and its accompanying `toString`, `@@species`, `@@toPrimitive`, `@@hasInstance` and `@@metadata`) and `DOMException` constants
- Everything must work when the corresponding global built-in is missing, broken, or replaced
- Pure gives no blanket guarantee for exported method names. Factory-produced functions such as bound helpers and dispatchers can lose `.name`. Wrapped constructors can also lose `.length`. See `override/internals/make-built-in.js`
- TypedArray polyfills, including the constructors, have empty overrides. `actual/typed-array` exports the shared `internals/path` namespace with entries such as `Object` and `Array`. Individual constructor entries such as `actual/uint8-array` export the host constructor when available
