# unit-pure

The pure-flavor half of the unit tests. Read `tests/unit-global/AGENTS.md` for naming, the generated index, shared assertions and how the suites run; only the differences are below.

## Target environment

Same as the global tests, with one restriction on top: pure tests must not touch the modern standard library, and the lint config enforces that here and in `tests/helpers/`. The polyfill under test cannot be assumed to exist on the built-ins either - that is the whole point of the flavor.

## What differs

- A test imports the entry point instead of relying on a patched global: `import at from '@core-js/pure/es/array/at'`
- Instance methods arrive as plain functions taking the receiver first, so `[1, 2, 3].at(-1)` becomes `at([1, 2, 3], -1)`. The behavioral assertions stay the same; only the call shape changes
- Check descriptors only on members of the pure export. See the [exceptions to global isolation](../../packages/core-js-pure/AGENTS.md#semantics)
- Not every global test has a twin here: a feature that pure does not implement, the TypedArray family above all, has no pure counterpart to test
- The reverse also happens: the `helpers.*` files cover the iteration helper entries, which both flavors ship but only this suite tests
- Follow the [pure metadata guarantees](../../packages/core-js-pure/AGENTS.md#semantics). Use `assert.name` only for methods known to preserve their name.
- `assert.looksNative` is meaningless here and must not be used: a pure entry is a plain function that neither is nor pretends to be native - that assertion belongs to the global flavor, whose installed polyfills do look native
