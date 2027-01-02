# core-js-compat

The published query API uses CommonJS and supports Node 6.4. The build inputs under `src/` use the [development baseline](../../scripts/AGENTS.md#target-environment) and stay out of npm.

## Sources and outputs

- `src/data.mjs` defines feature support and module order. That order also drives the global indexes and default bundle. Support data records engine behavior, not a minimum runtime version.
- `src/mapping.mjs` supplies version inference between engines for both `data.json` and `external.json`. `src/external.mjs` covers features outside core-js. Keep target parsing and engine aliases in `targets-parser.js`.
- Register new modules in `src/modules-by-versions.mjs` under the release introducing them. An omitted module falls into the generated 3.0 bucket.
- `scripts/build-compat/entries.mjs` derives `entries.json` from the actual core-js entry files and checks `core-js` and `core-js-pure` for circular dependencies. Keys include the package name. Module entries record only themselves; when auditing what loads at runtime, check any imports inside those modules too.
- Edit the sources, never the generated JSON. Run `npm run prepare` to refresh indexes, aliases, module lists, version data and probe data together.

## Checks

- Match new data to [runtime probes](../../tests/compat/AGENTS.md). Confirm the boundary on the relevant engines before changing a version.
- Run `npm run test-compat-data` for probes and version coverage. The version check fetches the published initial release's data. `npm run check-mapping` also goes online.
- Run `npm run test-compat-tools` for queries and `npm run test-entries` for entry changes. Keep the public `.d.ts` files aligned with the API and run `npm run test-type-definitions`.
