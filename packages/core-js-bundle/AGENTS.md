# core-js-bundle

Prebuilt global browser bundles for the [core-js runtime baseline](../core-js/AGENTS.md).

- Run `npm run prepare` for the runtime inputs, license and copy of `packages/core-js/postinstall.js`. Then run `npm run bundle-package` for `index.js`, `minified.js` and `minified.js.map`.
- Change the [builder](../core-js-builder/AGENTS.md) or `scripts/bundle-package/bundle-package.mjs`. Keep minified output safe for legacy parsers and page encodings. Check the map URL and its source when changing filenames.
- Verify both variants through [Karma](../../tests/unit-karma/AGENTS.md). Check packaging with `npm run test-publint`.
