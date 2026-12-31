# unplugin

The runner follows the [development baseline](../../AGENTS.md#target-environment). This directory has its own `package.json`. The commands are in the map of `tests/AGENTS.md`, the rules of the fixtures in `tests/transpiler-fixtures/AGENTS.md`.

## The `pre -> post` check

The unplugin fixture runner also checks usage fixtures through `pre -> post` on one instance and filename, including error baselines.

- It compares exact import sets (including absolute paths and package aliases) with the single pass already held to the Babel baseline or its explicit sidecar
- Entry-global has no pre+post mode
- Phase comparisons have separate counters and a corpus floor; regeneration does not verify them
- Existing exact import differences in `phase-imports.mjs` are reported as open debt, never as passed parity: a changed or stale difference fails. `npm run test-unplugin-fixtures -- --strict-pre-post` also fails on that remaining debt
- Removing a fixture or skipping its phase check cannot silently retire its record
- This import gate does not prove runtime equivalence or structural parity; those remain separate oracles
