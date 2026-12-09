# unit-global

QUnit unit tests for the global flavor: one file per polyfill module, named after it, asserting the behavior the specification requires of the installed built-in. A few dozen files carry a module name that no longer exists - the ES5-era built-ins the baseline assumes rather than polyfills - and they stay to pin the behavior the library relies on. These conventions also govern `tests/unit-pure/`, which documents only what differs.

## Target environment

Modern syntax, transpiled to ES5 by Babel before running - the same file is executed in Node, in browsers through Karma and Playwright, and in Bun, so nothing here may depend on one of them. `tests/helpers/` is shared with the pure tests and is therefore held to their restrictions, which is why a helper cannot reach for a modern built-in.

Run with `npm run test-unit-node`, `npm run test-unit-karma`, `npm run test-unit-bun` or `npm run test-unit-deno`; each runs `bundle-tests-unit`, which requires the pre-built `packages/core-js-bundle/index.js` from `npm run bundle-package` (Karma also loads `minified.js`), so after changing runtime code run `npm run bundle` rather than the suite alone.

## Conventions

- The file name is the module name. It has to start with `es.`, `esnext.`, `web.` or `helpers.`, because the generated index only imports files matching that shape - a test named anything else is silently never run
- `index.js` is generated from the directory listing and gitignored
- A test for a method opens by pinning its shape - that it is a function, its arity, its name, that it looks native, and that it is non-enumerable - and only then asserts behavior. What is not a method pins whatever shape it has instead: that a constructor is an object, that a well-known symbol sits on the prototype non-enumerably
- Assertions come from `tests/helpers/qunit-helpers.js`: `arity`, `name`, `looksNative`, `nonEnumerable`, `nonConfigurable`, `nonWritable`, `isFunction`, `isIterable`, `isIterator`, `arrayEqual`, `closeTo`, `same`, `notSame`, `avoid`, `required` and the rest. Use them instead of hand-rolled equivalents - they carry the descriptor and engine caveats
- Test fixtures come from `tests/helpers/helpers.js`, imported by most of the suite: the builders for the awkward inputs a specification demands - `createIterable`, `createAsyncIterable`, `createIterator`, `createSetLike`, `nullProto`, `createConversionChecker`, `nativeSubclass`, `createTypedArraySortCases` and the rest. Hand-rolling one of these usually means testing your own mock instead of the polyfill
- Environment differences that several tests share live in `tests/helpers/constants.js` - the engine flags, the typed-array lists, the descriptor and function-name capabilities. Probing inline is for what only one test needs, such as whether this engine has `SharedArrayBuffer` at all
- Assert what the specification requires, not what the current implementation happens to return
- Global tests exercise the installed built-in. The `URL` constructor tests use native `URL` when it passes feature detection and the polyfill in older browsers where `URL` is missing or incompatible. After changing the URL polyfill, run `npx run-s prepare bundle-package test-unit-node` to rebuild the pure copy and the bundles. The `unit-pure` constructor tests exercise the polyfill in the Node runner's [VM without a native `URL`](../unit-node/stripped-realm.mjs)
