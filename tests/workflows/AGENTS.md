# Workflow tests

Run `npm run test-workflows` after changing [workflow rules](../../.github/workflows/AGENTS.md). Keep parsing, alias resolution and explicit top-level permissions covered in `permissions.mjs`. The test cannot decide which scopes each job needs. Review those against the job's steps.
