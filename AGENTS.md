# core-js@3

Modular standard library for ECMAScript, proposals and web standards. The maintained 3.x line is `master`. Global polyfills patch built-ins. Pure entries export features without patching them.

## Working in an area

Before planning, editing, reviewing, debugging or relying on a file, read every `AGENTS.md` from the repository root down to its directory. The nearest guide wins. Some harnesses load only part of the chain.

- List guides with `git ls-files --cached --others --exclude-standard '*AGENTS.md'`. Looking up a path or symbol can come first.
- Include areas used for evidence. For example, checking an entry against a probe also requires the compat test guide.
- Read a guide's adjacent `agents/` files when its task description applies.
- In a subagent brief, name the guide paths for its scope and require reading them first.

## Target environment

- **Polyfills and compat probes** use ES3 syntax. Implementations must work with the ES3 standard library. See [runtime rules](packages/core-js/AGENTS.md) for capability checks.
- **Published tooling** uses CommonJS. Keep `core-js-compat` compatible with Node 6.4 and `core-js-builder` with Node 8.9.
- **Development scripts and Node-only tests** target Node `^22.22.2 || >=24.15.0` syntax and built-ins. They normally run under [the zx bootstrap](scripts/AGENTS.md#target-environment); code that runs or is imported outside `zx` stays zx-free, and the `globalsZX` binding in `tests/eslint/eslint.config.js` follows how each file runs. Dependencies for [composite commands](scripts/AGENTS.md#target-environment) can require newer Node versions. Prefer a recent Node (26+) and npm (11+) from nvm for development.

## Repository map

Each npm workspace lives under `packages/` and has the same directory and package name.

| Package | Responsibility |
|---|---|
| [core-js](packages/core-js/AGENTS.md) | Global implementations, helpers and entry points |
| [core-js-pure](packages/core-js-pure/AGENTS.md) | Shared sources with pure overrides |
| [core-js-compat](packages/core-js-compat/AGENTS.md) | Compatibility data, version history and target queries |
| [core-js-builder](packages/core-js-builder/AGENTS.md) | Custom bundles and module lists |
| [core-js-bundle](packages/core-js-bundle/AGENTS.md) | Prebuilt browser bundles |

- [Scripts](scripts/AGENTS.md) own generation, packaging and maintenance, including the tracked Deno build under `deno/corejs/`.
- [The test guide](tests/AGENTS.md) maps suites to commands and prerequisites.
- [The docs tree](docs/AGENTS.md) holds the site content. [Website](website/AGENTS.md) builds and deploys it.
- [GitHub Actions](.github/workflows/AGENTS.md) runs CI and publishing workflows.

## Conventions

- Run commands from the repository root. Use kebab-case file names and English comments, ASCII where possible.
- Use Conventional Commits 1.0.0 for proposed and authored messages. Write a short English imperative, for example `fix(array): preserve sparse entries`. Omit the scope for unrelated areas. Mark breaking changes with both `!` and a `BREAKING CHANGE:` footer explaining the migration.
- Cover behavior changes with related tests. Never remove or retarget a failing test to get a green run.
- Record user-visible changes to published packages under `### Unreleased` in `CHANGELOG.md`. Group related fixes, name the affected API and include the regressing release when known.
- Edit the sources of generated files. Check [the generation pipeline](scripts/AGENTS.md#the-generation-pipeline) before editing an index or pure copy.
- Before creating or editing an `AGENTS.md` or a file under `agents/`, read `agents/writing-agents-md.md`. A new package or test / tool area needs its own guide and a row in the relevant map. Run `npm run test-agents-md` after changes.

## Checking a change

Use the [test map](tests/AGENTS.md) to choose the runners that exercise the change. Reserve `npm run lint` and `npm test` for a final check covering their full scope. Run a composite once, never on the same invocation line as one of its members.

Lint changed files with the ESLint 10 binary installed by the lint runner. If the binary or a plugin is missing, install the locked dependencies with `npm ci --prefix tests/eslint`. Pass the config explicitly. The first command checks code including fenced examples. For Markdown also run the second command on the Markdown files to check the text.

```sh
./tests/eslint/node_modules/.bin/eslint --config ./tests/eslint/eslint.config.js path/to/file.js path/to/file.md
./tests/eslint/node_modules/.bin/eslint --config ./tests/eslint/markdown.config.js --no-inline-config path/to/file.md
npm run codespell -- path/to/file.js path/to/file.md
```

Use ESLint for style. The repository does not use Prettier. Spelling checks need `codespell` from pip. The runner skips it when absent locally, but CI installs it. Fix typos in place. Only genuine identifiers belong in `ignoreWords` in `tests/codespell/runner.mjs`.
