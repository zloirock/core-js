# core-js-builder

The published CommonJS API in `index.js` supports Node 8.9 and later. Its build dependencies and the repository's test runners have separate requirements.

- Select modules through `core-js-compat/compat`. Preserve the legacy `blacklist` option alongside `exclude`.
- Only `bundle` uses webpack 4. Keep module resolution tied to the builder's copy of core-js. The emitted code must run on the [polyfill baseline](../core-js/AGENTS.md).
- `cjs` and `esm` produce lists of module loads. Check both import styles when changing module paths.
- `config.js` supplies the banner used by both this builder and the [bundle package](../core-js-bundle/AGENTS.md). Keep the public signature in `index.d.ts` in sync.
- After `npm run prepare`, run `npm run test-builder` and `npm run test-type-definitions`. Rebuild `core-js-bundle` when output changes.
