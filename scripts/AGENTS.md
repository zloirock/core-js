# scripts

Build, bundling and maintenance scripts for the monorepo.

## Target environment

Node `^22.18.0 || >=24.11.0`, running under `zx` through the `zxi` bootstrap:

```sh
npm run zxi [time] [cd] path/to/script.mjs [-- -- args...]
```

The root composites use the locked npm-run-all2, whose supported Node range is `^22.22.2 || ^24.15.0 || >=26.0.0`.

That means, inside such a script:

- the `zx` globals are ambient - do not import them
- `globalsZX` in `tests/eslint/eslint.config.js` is the list of them, and the lint config enforces it: an undeclared global is reported as undefined. The list is curated, not everything `zx` injects, so a feature a script needs is declared there first
- `fs` is fs-extra rather than `node:fs`, so `pathExists`, `outputFile` and the rest of it are available, and `glob` is globby. Check behavior before swapping a `node:fs` call: `fs.remove`, for one, is always recursive and forced
- `fs.realpath` is not the native one: it keeps input case on macOS and 8.3 names on Windows, so use `fs.promises.realpath` when comparing against a natively resolved path
- `$.verbose` is on, so `zx`'s `fetch` logs request headers and bodies to `stderr`; set `$.verbose = false` when sending credentials
- if the script's own directory contains a `package.json`, `zxi` installs its dependencies first and prefers its local binaries
- `time` prints the duration, `cd` runs the script with its own directory as the working directory, and `-- --` passes following arguments verbatim into `argv._`

The path is resolved against the repository root, not the current directory, so `zxi` is run from the root and given a root-relative path.

Plain Node exceptions use only `node:` builtins. `prepare-monorepo.mjs` and the Pages workflow helper `pages-branches.mjs` must run before dependencies are installed. `check-v8-fast-mode.mjs` starts separate Node processes for the V8 checks.

## The generation pipeline

`prepare.mjs` is the whole of `npm run prepare`, and the order is a dependency chain, not a preference:

- `clean.mjs` deletes what the following steps regenerate - the entry layers of `packages/core-js`, the test bundles, and everything in `packages/core-js-pure` outside a whitelist of hand-written files. A new hand-written file there has to join that whitelist or it disappears on the next prepare. No script of its own, it only runs as part of prepare
- `build-entries-and-types/` (`npm run build-entries`) turns the feature registry into the entry points and `entries.json`; it has its own `AGENTS.md`
- `copy.mjs` copies `core-js` into `core-js-pure`, lays `override/` over the result, and distributes `LICENSE` to every package. Also has no script of its own
- `build-compat/` (`npm run build-compat`) generates the `.json` of `@core-js/compat` from its `src/*.mjs`, plus `tests/compat/compat-data.js`. It runs last because it reads the `entries.json` that `build-entries-and-types/` wrote

Type definitions come from that same directory (`npm run build-types`), but not from this pipeline - they are built in the lint gate.

## The rest

Use the npm commands below. Script names can differ from file names.

- `zxi.mjs` (`npm run zxi`) - the bootstrap described above
- `assert-es5.mjs` - the ES5 parse gate, shared by `bundle-tests/` and `tests/e2e-libs`: both ship what they build to real IE11, and both are otherwise only ever checked in a modern realm
- `prepare-monorepo.mjs` (`npm run prepare-monorepo`, alias `p`) - the dependency side: wipes `node_modules`, copies `package.tpl.json` to `package.json`, installs
- `bundle-package/` (`npm run bundle-package`) - generates `packages/core-js-bundle/index.js` and `minified.js` (overridable with `bundled-name <name>` and `minified-name <name>`). Adding `esmodules` builds the modern variant (`targets: { esmodules: true }`) into the same default filenames, so pass distinct `bundled-name` and `minified-name` values when keeping both plain and minified variants side by side (the `Build bundles` job in `.github/workflows/website.yml` keeps only the minified pair side by side, so it passes just `minified-name`)
- `bundle-tests/` (`npm run bundle-tests`, or `bundle-tests-unit` and `bundle-e2e-usage-pure` separately) - the QUnit and e2e bundles under `tests/bundles/`, and the index files that list what goes into them. `npm run bundle` is this plus `bundle-package`
- `build-url-idna-data.mjs` (`npm run build-url-idna-data`) - regenerate the tracked `packages/core-js/internals/url-idna-data.js` on Unicode updates. This runs separately from `prepare`. Set `UCD_DIR` to use local inputs instead of downloading them.
- `check-v8-fast-mode.mjs` (`npm run check-v8-fast-mode`) - check built-in property storage after loading core-js. See `packages/core-js/AGENTS.md` for interpreting the output.
- `check-unused-modules.mjs` (`npm run check-unused-modules`) - reports modules, internals and pure overrides that nothing references. It prints its findings without failing
- `check-compat-data-mapping.mjs` (`npm run check-mapping`) - compares the compat data against upstream release histories, so it goes online
- `check-dependencies/` (`npm run check-dependencies`) - reports outdated dependencies of every workspace, printing a table per package and failing nothing
- `check-actions/` (`npm run check-actions`) - checks the GitHub Actions versions; the one check that `npm run check` leaves out
- `canon/` (`npm run canon`) - canonical-helper search over the plugin packages and the `@core-js/compat` sources, to run before writing a new function or branch there; its `delta` subcommand audits a diff's added symbols afterwards, and `sets` enumerates the sites that walk a wrapper set by hand - those add no symbol, so `delta` is blind to them. Has its own `AGENTS.md` with the command reference
- `update-version.mjs` (`npm run update-version`, alias `u`) - the version bump: rewrites the version and the year wherever they are spelled out, from the READMEs and `CHANGELOG.md` to `LICENSE`, the shared store of the runtime and the docs
- `prepublish.mjs` (runs as the first half of `npm run publish`) - the release gate; among other things it refuses to publish while the by-versions data still carries an `unreleased` bucket
- `downloads-by-versions.mjs` (`npm run downloads`) - npm download statistics grouped by version
- `usage/` (`npm run usage`) - measures core-js usage across the top sites, with a real browser

## Rules

- Console output convention: phase lines on green, labels, file names and numbers in cyan, rewrites in yellow, failures in red; no plain white base
