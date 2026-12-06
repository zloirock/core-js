# The evaluation cache

How the differential remembers its results and what to do when one is in doubt. Files are named from this suite's directory.

Results are remembered under `~/.cache/core-js-differential/worktrees/<realpath-hash>/`, separately for each worktree. An entry's address names everything its answer depends on - its own output with checkout-relative identities for generated helper imports, what ran before it in the chunk, the harness and the Node - so a plugin edit re-runs only what it changed and a corpus edit re-runs what follows it, except what a fresh worker computed there: nothing of the chunk reaches it (`CHUNK_FREE` in `cache-store.mjs`). The mechanics are stated where they live: addresses, the audit and what is never stored in `cache-store.mjs`, borrowing between worktrees and run snapshots in `worktree-cache.mjs`, the runtime stamps in `runtime-stamps.mjs`, what else can move a cached result in `cache-machinery.mjs`.

- The cache decides no verdict: it skips work whose answer is known, and a rotating audit re-computes a slice each run. A silent audit is the normal case; a group the summary counts as `drifted` was replayed live, and a real product divergence still fails - on live values
- To re-check one result, re-run its chunk (`DIFF_SHARD="k/N"`) or the run itself - both re-compute what you doubt
- `INVALIDATE_CACHE=1` discards only this worktree's cached results and re-executes the corpus, preserving its audit counter. **A last resort, not a habit**: it makes the audit's message disappear and leaves the hole for the next person. Use it only when a run is suspect in a way the address cannot express, and say which way
- To check a core-js edit, run with `DIFF_STRICT_RUNTIME=1`, as CI does: a local run otherwise keeps the evaluations cached before the edit (`applyRuntimeStamps` in `cache-store.mjs`)
- A cache of another worktree is only read, never written, and only while this worktree has none of its own
- CI restores this directory before the differential and saves it after a successful job, under a new key per run and attempt: GitHub Actions caches are immutable, so a fixed key would stop saving newly evaluated cells and advancing the audit counter. The job is split between runners, and each keeps and restores the snapshot of its own share alone, so a changed number of runners starts cold
