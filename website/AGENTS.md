# website

The generator of the documentation site. Its content comes from `docs/`.

## Target environment

Two of them:

- the build follows the [development baseline](../AGENTS.md#target-environment), with its own `package.json` and Vite as the bundler
- the pages are held to the same baseline as the library: the site of a polyfill has to run where the polyfill runs. `vite.config.mjs` states it - the legacy plugin targets IE 11, Chrome 38, Safari 7.1 and Firefox 15 and derives the CSS targets from the same list - so `src/js/` and `src/scss/` are written against that, not against a current browser. The legacy plugin injects no polyfills of its own; the pages load a built core-js bundle instead

## Commands

```sh
npm run build-website-local    # what you want locally: builds core-js, gathers the docs inputs, renders the current branch
npm run build-website          # render prepared inputs (all versions unless branch=<name> is supplied)
```

`index.mjs` cleans the output, runs Vite (which loads `vite.config.mjs` without `zx`), renders pages, copies assets and checks links. The [website workflow](../.github/workflows/website.yml) copies only `scripts/runner.sh`, `scripts/runner.mjs` and `scripts/helpers.mjs` to the server, where `runner.sh` starts `runner.mjs` under a bare `node` before the repository is cloned or dependencies are installed, so `runner.mjs` and `helpers.mjs` must stay on `node:` builtins alone. A push to `master` covers every version in the registry; a push to any other branch builds that branch alone, into its own path.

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
- `{docs-version}` is resolved here, so a link written without it in `docs/` cannot be fixed at build time
