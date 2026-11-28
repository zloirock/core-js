# GitHub Actions workflows

- Declare top-level `permissions` in every workflow, including reusable ones. Use `permissions: {}` when no job needs any `GITHUB_TOKEN` permissions.
- Grant extra scopes only to the job that needs them. Job-level `permissions` replace the workflow defaults, so include `contents: read` if that job also uses `actions/checkout`.
- Reuse `*not-duplicate` for new jobs in `ci.yml`. Pushes already cover pull requests from this repository. Pull requests from forks need their own run.
- Run `npm run test-workflows` for shared workflow rules.
