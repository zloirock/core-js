# core-js@3

core-js is a modular standard library for ECMAScript, TC39 proposals and web standards. We maintain 3.x on `master`.

Global polyfills patch built-ins. Pure entry points export features without patching them.

## Working in an area

Before planning, editing, reviewing, debugging or relying on a file, read every `AGENTS.md` from the repository root down to its directory. The nearest guide wins if rules conflict.

- Include files used only as evidence. For example, read the compat test guide when checking an entry against a probe.
- You can look up paths and symbols first.
- Some tools load only part of the chain. List all guides with `git ls-files --cached --others --exclude-standard '*AGENTS.md'`.
- Read files in the adjacent `agents/` directory when the guide calls for them.
- In each subagent brief, list the relevant guide paths and require the subagent to read them first.

## Target environment

- **Polyfills and compat probes** use ES3 syntax. Polyfills must work with the ES3 standard library. See the [runtime rules](packages/core-js/AGENTS.md).
- **Published tools** use CommonJS. Support Node 6.4 in `core-js-compat` and Node 8.9 in `core-js-builder`.
- **Development scripts and Node-only tests** target Node `^22.22.2 || >=24.15.0` syntax and built-ins. Composite commands may require newer Node versions. For development, prefer Node 26+ and npm 11+ from nvm.
  - Most scripts and test runners use the [zx bootstrap](scripts/AGENTS.md#target-environment). Code that runs or is imported outside `zx` must stay zx-free.
  - Keep the `globalsZX` binding in `tests/eslint/eslint.config.js` in sync with how each file runs.

## Repository map

Each npm workspace lives in `packages/<package-name>/`.

| Package | Responsibility |
|---|---|
| [core-js](packages/core-js/AGENTS.md) | Global implementations, helpers and entry points |
| [core-js-pure](packages/core-js-pure/AGENTS.md) | Shared sources with pure overrides |
| [core-js-compat](packages/core-js-compat/AGENTS.md) | Compatibility data, version history and target queries |
| [core-js-builder](packages/core-js-builder/AGENTS.md) | Custom bundles and module lists |
| [core-js-bundle](packages/core-js-bundle/AGENTS.md) | Prebuilt browser bundles |

- [Scripts](scripts/AGENTS.md) handle generation, packaging and maintenance, including the tracked `deno/corejs/` build.
- The [test map](tests/AGENTS.md) lists suites, commands and prerequisites.
- The [website generator](website/AGENTS.md) builds and deploys the site from [docs](docs/AGENTS.md).
- [GitHub Actions](.github/workflows/AGENTS.md) runs CI and publishing workflows.

## Conventions

- Run commands from the repository root.
- Use kebab-case filenames and English comments, ASCII where possible.
- Use [Conventional Commits](CONTRIBUTING.md#style-and-standards) when proposing or writing commit messages.
- Cover behavior changes with tests. Never remove or retarget a failing test to get a green run.
- Record user-visible changes to published packages under `### Unreleased` in `CHANGELOG.md`. Group related fixes, name the affected API and include the regressing release when known.
- Edit the sources of generated files. Check the [generation pipeline](scripts/AGENTS.md#the-generation-pipeline) before editing indexes or pure copies.
- Before creating or editing an `AGENTS.md` or a file under `agents/`, read `agents/writing-agents-md.md`. Run `npm run test-agents-md` afterward.
- Each new package, test area or tool area needs its own guide and a row in the relevant map.

## Checking a change

- Choose relevant suites from the [test map](tests/AGENTS.md).
- Reserve `npm run lint` and `npm test` for final checks that cover their full scope.
- Run each composite command once. Never put it on the same command line as one of its members.
- Use ESLint 10 from `tests/eslint` and pass the config explicitly. If the binary or a plugin is missing, run `npm ci --prefix tests/eslint`.

Lint changed files with the first command. It also checks fenced examples. For Markdown, run the second command as well to check the prose. Then check spelling.

```sh
./tests/eslint/node_modules/.bin/eslint --config ./tests/eslint/eslint.config.js path/to/file.js path/to/file.md
./tests/eslint/node_modules/.bin/eslint --config ./tests/eslint/markdown.config.js --no-inline-config path/to/file.md
npm run codespell -- path/to/file.js path/to/file.md
```

- ESLint enforces code style. The project does not use Prettier.
- CI installs `codespell` via pip. Local runs skip the spelling check if it is missing.
- Fix typos in place. Reserve `ignoreWords` in `tests/codespell/runner.mjs` for genuine identifiers.
