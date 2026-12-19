# Scripts

## Target environment

Scripts follow the [tooling baseline](../AGENTS.md#target-environment). The locked `npm-run-all2` requires Node `^22.22.2 || ^24.15.0 || >=26.0.0` for composites such as `npm test`, `npm run lint` and `npm run bundle`, and dependencies of some runners can require newer Node releases.

Use the root npm commands. For a zx script the bootstrap is `npm run zxi [time] [cd] path/to/script.mjs [-- -- args...]`.

- Pass a repository-relative path. `time` prints elapsed time, `cd` switches to the script directory before execution, and `-- --` passes following arguments verbatim into `argv._`.
- `zxi.mjs` installs dependencies from a local `package.json` and prefers its binaries. Use ambient zx globals without importing them. `fs` includes fs-extra and `glob` uses globby. Check `globalsZX` in `tests/eslint/eslint.config.js` before using another global.
- Check behavior before replacing a `node:fs` call: `fs.remove` is always recursive and forced, and `fs.realpath` is not the native one (it keeps input case on macOS and 8.3 names on Windows), so use `fs.promises.realpath` when comparing against a natively resolved path.
- `$.verbose` is on, so `fetch` logs request headers and bodies to `stderr`; set `$.verbose = false` before sending credentials.
- Keep `prepare-monorepo.mjs`, `pages-branches.mjs` and `check-v8-fast-mode.mjs` runnable with plain Node; the Pages workflow invokes `pages-branches.mjs` directly, and webpack loads `bundle-tests/webpack.config.js` without `zx`.
- `npm run prepare-monorepo` removes installed dependencies in the directories it manages and runs a root install. Use it for setup. `npm run refresh` also updates dependencies and runs the test pipeline.

## The generation pipeline

`npm run prepare` runs `prepare.mjs` in dependency order.

1. `build-indexes.mjs` writes the [generated runtime indexes](../packages/core-js/AGENTS.md#entry-points) in compat module order and both QUnit indexes from the test directories.
2. `clean-and-copy.mjs` clears test bundles and generated pure files, rebuilds `features/` aliases from `full/`, copies the runtime and applies pure overrides. Keep the two flavors' instructions separate. It also distributes licenses and copies the runtime install script into the bundle package.
3. `build-compat/` (`npm run build-compat`) reads those entries and the [compat sources](../packages/core-js-compat/AGENTS.md) to build the package JSON data and `tests/compat/compat-data.js`.

## Bundles and maintenance

- `npm run bundle` runs `bundle-package` then `bundle-tests`. The latter copies the regular library bundle into `tests/bundles/` alongside the QUnit assets and webpack test bundles.
- `bundle-package/` builds the [browser package](../packages/core-js-bundle/AGENTS.md). `esmodules` changes the targets but reuses the filenames. Pass distinct `bundled-name` and `minified-name` values to keep both variants.
- `npm run bundle-package -- deno` writes the tracked `deno/corejs/index.js`. Preserve the Deno exclusions for compatibility with its original API.
- `npm run build-url-idna-data` regenerates the Unicode tables independently of `prepare`. Set `UCD_DIR` for local inputs.
- `npm run check` groups the V8 checks, unused module report, online compatibility mapping check and dependency report. Inspect their output. Run `npm run check-actions` separately for workflow dependencies.
- `npm run update-version` updates version references across packages and documentation. `npm run downloads` reports download statistics and `npm run usage` measures usage in a browser.
- Use green for phase lines, cyan for labels, paths and numbers, yellow for rewrites and red for failures.
