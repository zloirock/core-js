# GitHub Actions workflows

- Declare top-level `permissions` even in reusable workflows. Use `permissions: {}` when no job needs token permissions.
- Grant extra scopes only to the job that needs them. Job permissions replace the defaults. Include `contents: read` when that job also checks out the repository.
- Reuse `*not-duplicate` in `ci.yml`. Pushes cover same-repository pull requests. Forks need a pull request run.
- Run `npm run test-workflows`. For Pages and Sauce changes also follow the [Sauce runner tests](../../tests/saucelabs/AGENTS.md#tests).
