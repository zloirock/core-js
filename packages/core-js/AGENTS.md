# core-js

The global CommonJS package installs polyfills on built-ins. The pure package shares these sources.

## Target environment

Use ES3 syntax and standard library features. Check capabilities before using newer built-ins, including property descriptors. Old engines without descriptors or native collections are part of the target. Where a feature cannot work, protect unrelated features and the application. See [supported engines](../../docs/web/docs/engines.md).

- Cache built-ins at initialization. For calls at runtime, uncurry prototype methods with `internals/function-uncurry-this` so later patches cannot redirect them.
- Use `internals/get-built-in` or `internals/get-built-in-prototype-method` for dependencies that may themselves need polyfills. Look them up at call time if they can load later. Read host objects through `internals/global-this`.
- Reuse small helpers in `internals/`. A dependency added to a common helper increases the cost of every entry that uses it.
- Put features in `modules/` and normally install them through `internals/export`. Use a specialized helper for behavior it cannot express, such as an accessor.
- Avoid direct imports of other polyfill modules inside `internals/` and `modules/`. Express dependencies in entry points so tools can still select individual features.

## Entry points

- The package root loads `full/`. The layers widen from `es/` (stable ECMAScript) through `stable/` (adds web standards) and `actual/` (includes stage 3) to `full/` (all proposals). Keep legacy proposal exports for compatibility.
- Edit the entry files directly, including `index.js`, `actual/index.js` and nested namespace indexes. Only `es/index.js`, `stable/index.js`, `full/index.js` and the `features/` aliases are generated here by `npm run prepare`.
- A granular entry needs its own feature and the dependencies it actually calls. Check the namespace and each applicable layer too. For prototype methods distinguish receiver-first exports, `virtual/` methods and `instance/` dispatchers.
- Consumers supply stable dependencies for `proposals/` and `stage/`. Do not add granular entries or dependencies to legacy `web/`. Keep `web/index.js` in sync with all `web.*` modules as checked by `tests/entries/content.mjs`.
- Load `configurator.js` before the modules its settings affect. Regenerate `internals/url-idna-data.js` only through the [Unicode update procedure](../../CONTRIBUTING.md#how-to-update-the-unicode-data-of-the-url-polyfill).

## Changing a polyfill

Read [the contribution checklist](../../CONTRIBUTING.md#how-to-add-a-new-polyfill) before adding a feature. Apply the entry boundaries above.

1. Check both flavors and [pure overrides](../core-js-pure/AGENTS.md).
2. Update the [compat registry and version data](../core-js-compat/AGENTS.md), the [probe](../../tests/compat/AGENTS.md) and the affected entry points. Register new built-ins in `tests/eslint/eslint.config.js`.
3. Cover the public APIs in `tests/unit-global/` and where applicable `tests/unit-pure/`. Add new entry loads to `tests/entries/unit.mjs`. Inspect the untested entries it prints even on success.
4. Rebuild and run the [relevant suites](../../tests/AGENTS.md#before-running). Build the minified bundle with `npm run bundle-package` first so the V8 checks use the current build. Inspect `npm run check-v8-protectors` for invalidation traces and `npm run check-v8-fast-mode` for built-ins switched to dictionary mode. Check the reports even on a zero exit status.
5. Update [the reference](../../docs/AGENTS.md) and its menu for new pages.
