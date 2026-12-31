# transpiler-perf

Complexity-class gates for both emitters. The corpus is real packages, pinned in this directory's `package.json` - large single-scope bundles, and sets of modules from tiny to mid-sized - plus synthetic sources that push a single analysis to its worst shape.

## Target environment

The runner follows the [development baseline](../../AGENTS.md#target-environment). This directory has its own `package.json`. Run with `npm run test-transpiler-perf`.

`--samples=N` sets the positive integer number of measured passes per lane. One complete warmup pass runs first by default and is not included in that count; `--no-warmup` disables it.

- The bare command defaults to 3 measured passes; CI explicitly uses `--samples=3`
- CI splits the cases between runners: `TRANSPILER_PERF_SHARD=index/total` leaves a run every `total`-th case, starting from the `index`-th, and the shards together are the whole corpus. Without it a run takes every case
- `npm run test-transpiler-perf-smoke` uses 1 measured pass over the same corpus, without warmup (`--samples=1 --no-warmup`). The full local composite (`npm test` / `npm run test-raw`) and routine agent checks use this shortcut, including the final perf gate of work unrelated to performance
- Agents use the bare command with its warmup and 3 measured passes for performance investigations, validating an optimization, or drawing before/after timing conclusions; compare the same corpus, warmup setting, sample count and environment on both sides

A one-sample result is a quick regression check, not evidence for a speedup or a reason to change a bound. Recheck timing failures with warmup and 3 samples before drawing conclusions. Changing option parsing or output formatting only needs focused checks of that behavior; it does not require a timing comparison.

## What the bounds mean

For local calibration, follow the rule above `CASES` in [index.mjs](index.mjs). A regression can pass the gate. Compare each lane with its own healthy median on the same machine, even when both runs pass.

They are discriminators of complexity class, not timing assertions, and they carry wide headroom on purpose: a quadratic regression in the scope or flow analysis overshoots them on any machine, while ordinary machine variance does not. Tightening them to fit an observed number turns a stable gate into a flaky one. The public unplugin stages are measured, including an entry-global lane and a pre+post snapshot lane. Each lane reuses its plugin/options and compares the median of the requested measured passes after the optional warmup. For an even count, the median is the mean of the two middle values; for one sample it is that sample. Every measured pass must meet its detection floor, including the first pass when warmup is disabled.

Some analyses also have deterministic call budgets, in the `*-complexity.mjs` suites of `tests/polyfill-provider/`: each counts the work of one analysis - calls, lookups or reads - and bounds it by the size of the input it walks. Their counters distinguish a regressed path without machine-dependent timing, and fail even where the timed run would never finish.

The synthetic cases exist because real code is never dense enough in any single dimension: reassigned names, guards, discriminants, lagged aliases. A quadratic root in the machinery behind one of them stays invisible on a real bundle and is catastrophic on the shape built for it. A case whose source is an array of module entries gates the per-call axis instead, the way a bundler feeds modules one by one.

## Application and realm sources

`applications.mjs` pins Excalidraw (MIT), NodeBB (GPL-3.0) and Squoosh (Apache-2.0) by commit/SHA-256. Sources are cached in `node_modules/.cache/applications` and verified outside timing. Source text is only transformed, never executed.

Applications cover both emitters/modes and unplugin `pre -> esbuild -> post` (same instance/filename; setup stays outside timing, while lowering is timed and preserves each file's module format). Preserve Squoosh's `h`, legacy decorators and assignment-style fields. RxJS `pre+post` has no lowering and runs all `pre` passes before `post`. Real-package and realm sources keep their own filenames (mark injecting CommonJS/UMD entries `cjs: true` to assert `require`-only core-js injections), and multi-module `pre+post` cases require distinct per-module filenames; all three realm sources must inject.

## Rules

- Every single-source case asserts an injection on every measured pass, and every multi-module case asserts at least its configured module injection floor (`injections`), so a detection-dead run cannot pass by being fast. Keep that property when adding a case
- Add a case when a change introduces a new analysis that could go superlinear, and pick a shape that maximizes what that analysis walks
- Investigate a reproducible timing failure for superlinear growth before changing a bound.
