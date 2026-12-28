# eslint

The runner applies `eslint.config.js` to code and `markdown.config.js` to Markdown text.

## Target environment

Use the [development baseline](../../AGENTS.md#target-environment). The directory has its own `package.json`, so the `zxi` bootstrap installs ESLint and every plugin here rather than at the root.

## How the code config is shaped

Rule sets are declared as plain objects at the top - `base` and `baseStyle` first, then the layers that restrict or relax it: `forbidModernBuiltIns`, `forbidES5BuiltIns`, `forbidNonStandardBuiltIns`, `forbidESAnnexBBuiltIns`, `useES5Syntax`, `nodeDev`, `tests`, `qunit`, `ts`, `markdown` and the rest. The exported array at the bottom is what binds them to globs.

That bottom part decides what actually applies to a file, and it is dozens of bindings with deliberately overlapping globs - no summary here can replace reading the ones that match. Three examples, picked because they carry product consequences rather than style:

- ES5 *syntax* is bound to `packages/core-js?(-pure)/**`, `tests/compat/*.js`, `tests/karma/qunit-errors.js`, `tests/unit-browser/*.js`, `tests/e2e-libs/harness/*.js` and `tests/helpers/**/*.cjs` (CommonJS helpers bypass the syntax-lowering loader in test bundles)
- the forbidden built-ins are a separate set. They apply to the same runtime packages, `tests/karma/qunit-errors.js`, `tests/unit-browser/*.js`, `tests/helpers/`, `tests/unit-pure/`, `tests/wpt-url-resources/`, `tests/compat/*-runner.js` and `tests/e2e-libs/harness/*.js`. The pure tests import the helpers, and `tests/compat/tests.js` uses modern built-ins to probe the engine
- the default pass checks fenced JavaScript and JSON examples in Markdown. The second pass checks the GitHub Flavored Markdown text.

Files that are not bound anywhere are usually not mis-globbed but listed in `ignores.js`, shared by both configs.

## Rules

- For Markdown text, use `--config ./tests/eslint/markdown.config.js --no-inline-config` so directives for examples cannot suppress checks on the surrounding text
- A new built-in polyfilled by the library has to be registered here as well, or the rules that forbid unpolyfilled built-ins will not know about it
- Adding a rule means adding it to the rule-set object it belongs to, not to a glob binding; the bindings compose rule sets, they do not spell out rules
- Bindings are ordered, later ones win. When a file ends up with unexpected rules, read the bindings that match it from the bottom up
- Every rule is introduced by a comment saying what it does, one comment for a run of related rules - the config is documentation as much as configuration, so keep that up when adding one
- Verify a config change by linting the files it is supposed to affect - a file the new glob should catch, and one it should not. `npm run test-eslint` lints the entire repository and is the release gate, not the way to check that an edit did what you meant; reach for it only when the question genuinely is repo-wide, such as a rule you have just turned on everywhere
