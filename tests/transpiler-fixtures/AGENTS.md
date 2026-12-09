# transpiler-fixtures

Shared fixtures for `@core-js/babel-plugin` and `@core-js/unplugin`, grouped by injection method: `entry-global/`, `usage-global/`, `usage-pure/`.

## Target environment

Fixture inputs are modern JS and TS source. The fixture runners parse and transform them without executing them, so nothing here has to satisfy the runtime floor; a few inputs are read, bundled, or executed by other suites (for example `tests/transpiler-integration/asset-externals.mjs`). The runners are Node `^22.18.0 || >=24.11.0`.

## Anatomy

Each fixture directory holds `input.mjs`, the source under test, and its options - `options.json`, with the plugin's own options always fully expanded, or `options.mjs` when an option cannot be expressed as static JSON (such as functions, `RegExp` values, `undefined`, non-finite numbers, getters, null-prototype objects or dynamic paths). The expected result is `output.mjs` or, for a fixture that must fail, `error.txt`; the two are mutually exclusive, and the runner fails a fixture that has both. `debug.txt` and `warnings.txt` are additional slots for fixtures that produce them.

Those files are the baseline of the default leg, babel-plugin on `@babel/core` 8. The v7 leg records divergences in `output.babel-v7.mjs` and matching `.babel-v7` siblings for `error`, `debug` and `warnings`; the unplugin leg uses `output-unplugin.mjs`, `debug-unplugin.txt` and `warnings-unplugin.txt`, sharing `error.txt` (or writing `output-unplugin.mjs` when unplugin succeeds on an input babel rejects). Each runner prefers its own sidecar over the baseline and drops it once the leg agrees again. Neither leg ever writes the baseline.

One detail bites: the v7 variant is all-or-nothing per fixture - once one sibling exists it owns every slot, so a fixture erroring under v7 while succeeding under v8 must have `error.babel-v7.txt` and no `output.babel-v7.mjs`.

Which sibling set the runner reads comes from `BABEL_VARIANT` - `npm run test-babel-plugin-fixtures-v7` sets it to `babel-v7`, and without it every slot is the baseline.

Variant output comparisons are normalized (`normalizeFixtureOutput` in `tests/babel-plugin/fixture-output.mjs` says how); the default Babel 8 snapshots stay exact.

`tests/babel-plugin-v7/skip.mjs` is the last resort, for a fixture whose v7 behavior cannot be expressed as a sibling at all. It is empty by design - reach for a sibling first, and if you add an entry, put it in a named bucket so the divergence stays inspectable.

## Regenerating

The runners over these fixtures are `npm run test-babel-plugin-fixtures`, `npm run test-babel-plugin-fixtures-v7` and `npm run test-unplugin-fixtures`. Each takes an optional path under this directory and runs only that subtree, which turns a full sweep of thousands of fixtures into a fraction of a second:

```sh
npm run test-babel-plugin-fixtures usage-pure/additional-packages
```

Expected files are not written by hand: `OVERWRITE=1` in front of any of those runners makes it record what the plugin currently produces instead of failing on the difference:

```sh
OVERWRITE=1 npm run test-babel-plugin-fixtures
```

It rewrites only the fixtures that actually changed and prints each one, so the report of a sweep is the diff itself. Each leg writes only what it owns - the default one the baseline, the others their siblings - so regenerate with babel first, or the siblings record a divergence from a stale baseline.

An explicit `OVERWRITE` run succeeds after regeneration and reports changed and unchanged fixtures separately from comparisons, so a full composite can continue through all three legs. Run the composite without `OVERWRITE` afterwards to verify the regenerated expectations.

## Rules

- A fixture diff shows what the emitter prints, not that the result works. The primary evidence for a fix is a runtime fail-before / pass-after in `tests/e2e-usage-pure/`; the fixture locks it afterwards. The exception is an observable that is runtime-dead - text copied into a body nothing ever invokes - which only a fixture can lock: an e2e or differential leg for it passes vacuously
- Never regenerate blindly. Read every diff: if the new output is correct, update the fixture together with its comment; if it is not, the fix is wrong
- Never delete a fixture that exposes a bug, and never retarget an existing one onto a different shape - that consolidates the bug instead of showing it. Restore the original input and add a new fixture next to it
- A fixture locks the current behavior *and* the assumptions behind it, and those assumptions may themselves be wrong. When a fix changes an existing output, analyze it, do not revert reflexively
- A sidecar is a proof obligation: show what the divergence actually IS before accepting it. The unplugin leg is compared STRUCTURALLY against the babel baseline through `tests/unplugin/structural.mjs`, whose header lists what counts as formatting. Remaining sidecars record reviewed differences beyond that contract; the accepted classes are enumerated in the unplugin package's `AGENTS.md`, and each one is debt to justify
- Lock every fix in both `usage-global` and `usage-pure`. `usage-global` is the primary product, and the pure fixture is usually the regression guard
- An expected output with no injection on a typed receiver means the resolver bailed - investigate before locking it in
- A row written in the wrong FORM is green and useless at once: the shape has to be the one whose route the row claims to cover. Three ways this fails silently: a PLAIN spelling where the route only fires on the nested one; a pure accessor where the route only fires once the receiver cannot be re-read; and a method that lives on one type only (`flat`, `findLast`) where the row is about the receiver's TYPE - that answers the same whether the type resolved or not, so the discriminator has to be a method several types carry (`at`), and it has to stand where the loss would show. Mutate the predicate the row exists for and see the row go red; a row that stays green does not cover it
- Multi-line fixtures use a different method per line, and a method that should demonstrate inference needs receivers from several families
  - In `usage-global` the per-line distinctness is load-bearing, not style: injection is observable only through the import set - the source is not rewritten - so two sites sharing a method produce one import and mask each other's regression
  - The same masking runs one level wider than the method, because what `usage-global` observes is the MODULE: a read of a proxy global pulls its whole FAMILY, so a negative row sitting beside a positive on that same global distinguishes nothing however differently the two are spelled. Every element a row spells collides that way, not only its claim: a default, a fallback or a helper receiver (`[1].values()`) repeated across rows masks the rows it repeats in, and only the claim's subject - a realm key, a receiver reading a different static per row - may repeat
  - And the runner's exit code cannot decide any of this - `usage-global` prints the source verbatim, so ANY edit to `input.mjs` reddens the run whether or not the injection moved. A seed-prove here compares the IMPORT SET of the broken and the intact source; a red run proves the text changed, not that the row covers its claim
- Rows that read one receiver must not change what it is for each other: a row that stores a shared literal into another literal's slot, hands it out or destructures it off a member root can widen that literal's member types for the whole file, and every row reading it then shows the generic entry instead of the typed one it exists to pin. Such a row takes an object of its own
- Probe with a method the default targets inject. An `esnext.*` module is stage-gated below `actual` and adds nothing of its own while its receiver still pulls the family, so `Iterator.range` looks alive and proves nothing - check `packages/core-js-compat/src/data.mjs`, not a remembered list of names
- Only a method that exists on several receiver types separates a widened inference from a narrowed one - `at` / `includes` across array and string, `forEach` / `map` across array and iterator; an Array-only shape resolves to its own generic fallback either way. In `usage-pure` only the array-and-string pair separates them, as an iterator's methods stay native there: the pure twin of an array-and-iterator row keeps `at` / `includes`, even where its rows share them
- One fixture is ONE claim: the shape, the boundary that decides it, and the negatives that pin that boundary. `input.mjs` has a hard limit of **30 physical lines**, including comments and blank lines. Split independent scenarios even below the limit when they share mutable setup or mask one another's imports. Duplicate the minimal setup each claim needs; never hide cases in a shared input, pack statements onto fewer lines, or remove coverage to meet the limit
- A longer input is allowed ONLY when the tested behavior itself cannot be split, such as a required nesting depth or alias-chain length. Its FIRST line must be `// fixture-size: 54 -- <reason>`, with the required integer ceiling (including this line) and a reason explaining precisely what splitting would stop testing. The shared fixture collector rejects missing, malformed, overgrown and obsolete exceptions, including during regeneration. A broad topic, shared setup, many variants or convenience is never a reason for an exception
- A TypeScript input passes `tsc`, or marks each line it rejects on purpose with a `// @ts-expect-error <why>` line above it; the gate is `tests/polyfill-provider/tsc-validity.mjs`, and its header says in what context. An input whose claim needs module semantics writes `export {}`, and the line limit counts the markers
- The line limit applies only to `input.mjs`. Generated expected outputs have no line limit; regenerate every output leg after splitting an input
- A directory name says the SHAPE under test or the negative it pins, never the bug that prompted it: a bug name goes stale the day the bug is fixed, and the fixture outlives it. Rename one you find in the same edit that fixes the behaviour
- Split by CLAIM, not by line count, and move the expected outputs with the input: every separated file keeps the leg-parity check of its own, or the split hides a divergence where the merged file showed one. Preserve the existing directory layout: splitting a flat fixture creates sibling fixture directories, never a new grouping level
- The leading comment block of `input.mjs` is the fixture's specification, and the rewrite mirrors it into every expected output. Four lines are usually enough for the input pattern, the injection decision and the non-obvious part; longer than that means it is narrating the transform step by step instead of saying why. Never name a helper function, a line number or an issue identifier there - all of them go stale. Every new fixture and every edit that touches `input.mjs` must start with this block (a comment below the first line of code does not count); untouched older fixtures gain one when next edited rather than in a bulk sweep
