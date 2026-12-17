# CI and local runs

Check the actual job in [ci.yml](../../.github/workflows/ci.yml) before interpreting a result.

- The Node test job crosses Linux, Windows and macOS with multiple Node versions. The Promise and Observable suites have their own Node matrix. Bun and Deno have dedicated jobs with the runtimes installed.
- Karma runs on Windows with IE11. Local browser coverage depends on the available executables. CI installs `codespell` for lint.
- `npm test` runs the `check` group, which CI omits. CI runs `test-saucelabs-runner` separately. The [Pages workflow](../../.github/workflows/build-and-deploy-pages.yml) runs real Sauce sessions against its commit's build.
- Neither `npm test` nor the CI test matrix runs Test262. Use `npx run-s prepare bundle-package test262` and check [selection and exclusions](../test262/AGENTS.md).
