# transpiler-differential

Run `npm run test-transpiler-differential` bare on the Node range in `tests/AGENTS.md`. This suite uses root dependencies. The diagnostic tokens `pure` (omit usage-global) and `babel` or `unplugin` (omit the other emitter and import parity) narrow coverage.

## What a pass proves

- Compare import sets and execute each rewrite against native. Reprint the source through unplugin without mutations and execute that output against native too. Fixtures own structural comparisons.
- Check pure and usage-global separately in stripped realms. A pure residual can exempt only the pure comparison. Count a stripped comparison as checked only when the raw snippet diverges from native in a fresh stripped worker. `strip: true` requests a check without proving that it was armed.
- Unarmed requested pure comparisons and global rewrites still run as native-semantics controls under `not-armed`. Compare global imports even on unarmed rows. A row may request a specific constructor or static removal with `missing` in both arming and transformed workers.
- A snippet load exception is observable. Worker crashes, timeouts and serialization errors fail the harness. Preserve the deadline through startup, import and top-level await.

Before adding, editing or reviewing corpus families, their observations or choice of checks, read `agents/designing-a-family.md`.

## Layout

- `generate.mjs` - deterministic families of snippets with results and effect logs
- `corpus-coverage.mjs` - registration and oracle checks for restored families, run by the coordinator; missing rows and disabled checks must fail independently of runtime results
- `arming-coverage.mjs` - executable checks of empirical arming, coverage accounting and worker failure reporting for both stripped legs
- `harness.mjs` - runs one snippet through the pure legs (native, both emitters, the print-through) and compares them
- `realm-runner.mjs` - starts an isolated evaluation worker; Script snippets use a CommonJS wrapper, matching the transpiler's script host, and have a distinct cache identity from Modules
- `realm-memo.mjs` - an in-process memo of realm evaluations for a consumer that repeats them; only `tests/babel-plugin/unit.mjs` switches it on, the differential's evaluations stay live and belong to the cache below
- `strip-manifest.mjs` - what may be removed from a realm, and the pairing rules that make a strip meaningful
- `strip-builtins.mjs`, `stripped-worker.mjs`, `global-leg.mjs`, `global-leg-worker.mjs` - the leg implementations
- `index.mjs`, `shard.mjs`, `shard-result.mjs` - the coordinator partitions the generated corpus. CI uses zero-based `DIFF_RUNNER="r/R"` to take every R-th chunk starting at r. Each runner accounts for and caches its own share. Runner zero performs the cross-emitter prechecks when both emitters run.
- `coverage.mjs` - which legs may abstain on a snippet, the reasons each may abstain for, and the accounting the coordinator enforces
- `rig-aliases.mjs` - live `self` / `window` slots for the proxy-hop corpora, installed from OUTSIDE the snippet; its header says why
- `serialize.mjs` - the runtime comparison's serializer, apart from `harness.mjs` on purpose (its header says why)
- `cache-store.mjs` - the evaluation cache, below; `cache.mjs` is its test (`npm run test-transpiler-differential-cache`), cheap enough for the edit loop
- `tmp/` - generated, gitignored

## The evaluation cache

Evaluations are remembered across runs, separately for each worktree, and the cache decides no verdict. Before acting on a group the summary counts as `drifted`, re-checking a result you doubt, checking a core-js edit with a local run, reaching for `INVALIDATE_CACHE`, or changing the cache itself: `agents/evaluation-cache.md`.

## Rules

- Never run snippets concurrently in a shared realm. Isolate chunks in processes and execute each chunk sequentially. Ordinary pure modules reuse full and stripped workers within the shard cap. Namespace-sensitive pure rows and the global stripped leg use fresh workers.
- Restore the exact descriptor in a `finally` block through the foreign helper or use a fresh realm for every evaluation.
- Every deep leg accounts for EVERY snippet it sees - CHECKED, or SKIPPED under a reason named in `coverage.mjs` (`LEGS`) - and the run fails when a leg's checked plus its skips do not equal the corpus. A new abstention is a new named reason there, never a bare early return, and a new leg declares its share in `LEG_FLOORS`; the header of `coverage.mjs` says why the equation alone is not enough
- A new finding is locked as a fixture, and, when it is a runtime defect, in `tests/e2e-usage-pure/` as well. This suite generates its inputs, so nothing here is a permanent regression guard
