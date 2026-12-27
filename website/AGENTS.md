# website

The generator of the documentation site. Its content comes from `docs/`.

## Target environment

- Use the [development baseline](../scripts/AGENTS.md#target-environment) for build scripts. Vite and its dependencies are installed from the local `package.json`.
- The site's JavaScript (`src/js/`) and CSS (`src/scss/`) target IE11, Chrome 38, Safari 7.1 and Firefox 15. The library itself supports older engines. Keep legacy chunks at ES5 with Terser in `vite.config.mjs`. The site loads the built core-js bundles and disables the legacy plugin's polyfills.

## Commands

```sh
npm run build-website-local    # what you want locally: builds core-js, gathers the docs inputs, renders the current branch
npm run build-website          # render prepared inputs (all versions unless branch=<name> is supplied)
```

`index.mjs` cleans the output, runs Vite (which loads `vite.config.mjs` without `zx`), renders pages, copies assets and checks links. A push to `master` builds the configured versions. Other branches get individual previews.

The [website workflow](../.github/workflows/website.yml) uploads `scripts/runner.sh`, `scripts/runner.mjs` and `scripts/helpers.mjs` independently of the checkout. The two JavaScript files must run under plain Node with only `node:` imports. Keep `docs/AGENTS.md` out of the blog and remove stale post copies on repeat builds.

## Layout

- `config/config.mjs` - paths of the input and output directories
- `config/versions.json` - the versions registry: label, branch or tag, output path, and exactly one default
- `scripts/runner.mjs` - prepares the inputs for all versions on the deploy server. Local builds do not run it
- `scripts/helpers.mjs` - shared by the local and the deployed build: the version registry, branch checkout and install, and the copy steps for blog posts, `CHANGELOG.md` / `CONTRIBUTING.md` / `SECURITY.md`, Babel standalone and the core-js bundles
- `build.mjs` - page generation, including the menu and the `{docs-version}` substitution
- `check-links.mjs` - checks internal links, anchors, menus and assets in the rendered site before publication
- `src/` - the site's own assets, hand-written except `src/public/`
- `dist/`, `templates/`, `src/public/` - generated and gitignored

## Rules

- The build writes into `docs/web/`. Files it puts there are outputs, not sources - see `docs/AGENTS.md`
- Each entry in `config/versions.json` needs a label and either a branch or a tag. Mark exactly one version with `"default": true`
- The version path defaults to the label and must be a unique directory name. Set `path` explicitly if the label contains URL or HTML delimiters such as `:`, `&` or `/`
- `build.mjs` resolves `{docs-version}/` in versioned links. Follow the [link rules](../docs/AGENTS.md#rules) for shared pages and heading fragments
