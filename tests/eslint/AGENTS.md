# ESLint

The zx bootstrap installs ESLint and its plugins here. Use the [root commands](../../AGENTS.md#checking-a-change) to lint specific files.

- `eslint.config.js` checks code and fenced JavaScript and JSON examples. `markdown.config.js` with `--no-inline-config` checks Markdown text independently of example directives. Both use `ignores.js`.
- Check all matching bindings in the exported array. Later rules win. Define rules in the appropriate rule set, explain each group in a comment and compose sets in the glob bindings.
- Keep ES3 syntax and built-in restrictions separate. Runtime packages, compat scripts in `.js`, browser scripts and `tests/unit-karma/qunit-errors.js` use ES3 syntax. Probes must access modern features. Transpiled pure tests, helpers and WPT resources still need built-in restrictions.
- Register new polyfilled built-ins here. Check published package rules separately from the development tooling rules, especially for the compat package's `src/` inputs.
- Verify each config edit with files the binding should include and exclude. Reserve `npm run test-eslint` for repo-wide checks.
