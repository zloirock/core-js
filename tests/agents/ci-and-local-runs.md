# CI and a local run

How the run in GitHub Actions differs from `npm test` on your machine.

- `npm test` runs the `check` group and the type smoke test. CI runs the full type matrix and skips the `check` group. Neither runs `test262`
- Karma adds IE11 and the lint job installs `codespell`, and both join a local run only on a machine that already carries them, so the bottom of the baseline and the spelling gate are exercised there unconditionally
- Check the job in `.github/workflows/ci.yml`. The `tests` job crosses operating systems with Node versions. The `transpiling` job pairs each OS with one Node version and runs the full Babel unit passes only on Ubuntu
- CI also runs `test-e2e-libs` and `test-saucelabs-runner` outside `npm test`. The [Pages workflow](../../.github/workflows/pages-and-sauce.yml) runs real Sauce sessions.
- `npm run test-service` skips the Docker image unless `RUN_SERVICE_DOCKER_TEST=1`. CI enables it on Ubuntu with Node 26. Windows skips the container process tests because it handles termination signals differently.
- The differential runs on Ubuntu with the latest Node, split by `DIFF_RUNNER` with `DIFF_STRICT_RUNTIME=1`. Its separate cache suite is in no workflow.

So a green CI is not a green `npm test` nor the other way round, and a single red matrix cell is a real failure.
