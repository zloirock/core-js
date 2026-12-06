# CI and a local run

How the run in GitHub Actions differs from `npm test` on your machine.

- The suites differ in both directions - for example, `test262` and the `check` group are in no workflow, while the wider type-definition matrix runs only there
- Karma adds IE11 and the lint job installs `codespell`, and both join a local run only on a machine that already carries them, so the bottom of the baseline and the spelling gate are exercised there unconditionally
- Most heavier jobs are matrixed over the three operating systems and the whole supported Node range, of which you run one point
- The differential has its own job, on Ubuntu with the latest Node alone, and its cache suite is in no workflow

So a green CI is not a green `npm test` nor the other way round, and a single red matrix cell is a real failure.
