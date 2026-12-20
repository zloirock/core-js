# Injection and rendering

## Options and API coverage

- Resolve globals, statics and instance properties (including accessors) from the [builtin definitions](../../core-js-compat/src/built-in-definitions.mjs). Check shared and method-specific entries. A global dependency need not implement the API or have a pure equivalent. For example, `fetch` needs Promise in global.
- An empty dependency list overrides the catch-all for that family, as for number `toString`. Apply argument count, string and object filters only on evidence.
- Follow the [shared options](../../core-js-babel-plugin/README.md#options) and [bundler options](../../core-js-unplugin/README.md#options) for version, mode, package, `additionalPackages`, `absoluteImports`, `importStyle`, debug and diagnostics.
- Check [target precedence](../../core-js-babel-plugin/README.md#targets) in the [shared resolver](../plugin-options/targets.js). For [filters](../../core-js-babel-plugin/README.md#include--exclude), distinguish module matching there from [pure entry selection](../index.js). The latter matches import paths directly, even where documentation suggests expansion.

## Entry loads and imports

- In `entry-global`, expand entries and subpaths in side-effect imports, free `require` calls (including supported indirect and optional calls), discarded sequence operands and standalone top-level `await import()`. Deduplicate loads while keeping earlier setup imports ahead of the expansion.
- Keep value loads even with unused bindings, including [TS import assignments](../../../tests/transpiler-fixtures/entry-global/audit-entry-ts-import-equals-require/input.mjs). Leave re-exports, shadowed loaders and arbitrary dynamic loads such as `import(...).then(...)` intact.
- Honor [disable comments](../../core-js-babel-plugin/README.md#disable-comments) on files, lines and entire next statements. Keep [mutation observation](../AGENTS.md#canon-owners-and-dialect-rules).
- [Reuse imports](../../../tests/transpiler-fixtures/usage-pure/audit-user-pure-import-dedup/input.mjs) only for compatible, visible values. Remove unused generated imports without erasing effects. Keep every reference bound and allocate names with `findUniqueName`.
- Check `plugin-options/` for configuration and global dispatch. Resolution, injection state, final import liveness and slot numbering live in `index.js`, `resolver.js` and `injector-base.js`.

## Syntax dependencies

In `usage-global`, supply [lowering dependencies](../detect-syntax.js) even without a source read. Measure the actual output with `@babel/plugin-transform-runtime` or inspect its helpers. Inlined helpers can hide omissions.

- Dynamic import, async functions, top-level and nested `await`, sync and async generators, `yield*`, for-of and for-await-of
- Object and iterable spread and rest, JSX spread and named RegExp groups
- Private fields and methods, auto-accessors, decorators, `using` and `await using`

Pure handles visible value uses without globally installing syntax dependencies.

## Rewriting claims

- Skip only uses the rewrite handles. Keep defaults, keys, arguments and surviving subtrees open to traversal. Narrow an excessive skip instead of abandoning the rewrite.
- In `detect-usage/`, use `guard-preparation.js` for probes and memo origins, `optional-split.js` for chain splitting and `members.js` for replacement spans and ordered effects on declined receivers.
- Unplugin rebuilds split chains from member and continuation plans. Babel guards the live path and revisits nested uses.
- Pass host subtrees through `hostSlot` in `render.js`. The Babel converter must handle every canonical builder, not arbitrary source nodes.
- `withVarScopeOwners` fixes a path's var scope for the walk. Never swap in a function or class under an existing path. Wrap a subtree moved to a new activation in a call.

## Instance calls, guards and asset URLs

- Cover direct calls, optional receivers and methods, prototype reads, extraction, callback arguments, explicit `call`, `apply` and `bind`, and continuing chains. Keep the receiver on member calls. Extraction does not bind it.
- Skip keys and arguments on skipped branches. Generated `call`, `apply` and `bind` assume standard behavior. Pure `== null` guards can treat `document.all` as nullish.
- Distinguish reads, presence tests, writes, updates and deletion. Keep implicit reads in updates and logical assignments. Never replace a write target with a call.
- Require real `Symbol.iterator` provenance, including supported imports and aliases. The string is an ordinary key. Respect user iterators and iteration effects.
- Pure uses [separate helpers](../detect-usage/globals.js) for retrieval (`get-iterator-method`), invocation (`get-iterator`) and membership (`is-iterable`).
- Preserve the `URL` callee in `new URL(<string or template>, import.meta.url)` for assets and workers in pure, including Babel's late sweep. Ordinary construction and global injection remain eligible.
