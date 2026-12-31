# transpiler-fixtures

Shared fixtures for `@core-js/babel-plugin` and `@core-js/unplugin`, grouped by injection method: `entry-global/`, `usage-global/`, `usage-pure/`.

## Target environment

Fixture inputs are modern JS and TS source. The fixture runners parse and transform them without executing them, so nothing here has to satisfy the runtime floor; a few inputs are read, bundled, or executed by other suites (for example `tests/transpiler-integration/asset-externals.mjs`). The runners follow the [development baseline](../../AGENTS.md#target-environment).

## Anatomy

Each fixture directory holds `input.mjs`, the source under test, and its options - `options.json`, with the plugin's own options always fully expanded, or `options.mjs` when an option cannot be expressed as static JSON (such as functions, `RegExp` values, `undefined`, non-finite numbers, getters, null-prototype objects or dynamic paths). The expected result is `output.mjs` or, for a fixture that must fail, `error.txt`; the two are mutually exclusive, and the runner fails a fixture that has both. `debug.txt` and `warnings.txt` are additional slots for fixtures that produce them.

Those files are the baseline of the default leg, babel-plugin on `@babel/core` 8. The v7 leg records divergences in `output.babel-v7.mjs` and matching `.babel-v7` siblings for `error`, `debug` and `warnings`; the unplugin leg uses `output-unplugin.mjs`, `debug-unplugin.txt` and `warnings-unplugin.txt`, sharing `error.txt` (or writing `output-unplugin.mjs` when unplugin succeeds on an input babel rejects). Each runner prefers its own sidecar over the baseline and drops it once the leg agrees again. Neither leg ever writes the baseline.

One detail bites: the v7 variant is all-or-nothing per fixture - once one sibling exists it owns every slot, so a fixture erroring under v7 while succeeding under v8 must have `error.babel-v7.txt` and no `output.babel-v7.mjs`.

Which sibling set the runner reads comes from `BABEL_VARIANT` - `npm run test-babel-plugin-fixtures-v7` sets it to `babel-v7`, and without it every slot is the baseline.

Variant output comparisons are normalized (`normalizeFixtureOutput` in `tests/babel-plugin/fixture-output.mjs` says how); the default Babel 8 snapshots stay exact.

`tests/babel-plugin-v7/skip.mjs` is the last resort, for a fixture whose v7 behavior cannot be expressed as a sibling at all. It is empty by design - reach for a sibling first, and if you add an entry, put it in a named bucket so the divergence stays inspectable.

## Regenerating

The runners over these fixtures are `npm run test-babel-plugin-fixtures`, `npm run test-babel-plugin-fixtures-v7` and `npm run test-unplugin-fixtures`. Pass one subtree path relative to this directory per run. Check the reported count.

```sh
npm run test-babel-plugin-fixtures usage-pure/additional-packages
```

Expected files are not written by hand: `OVERWRITE=1` in front of any of those runners makes it record what the plugin currently produces instead of failing on the difference:

```sh
OVERWRITE=1 npm run test-babel-plugin-fixtures
```

It rewrites only the fixtures that actually changed and prints each one, so the report of a sweep is the diff itself. Each leg writes only what it owns - the default one the baseline, the others their siblings - so regenerate with Babel 8 first. Review its diff before regenerating siblings against the new baseline.

An explicit `OVERWRITE` run succeeds after regeneration and reports changed and unchanged fixtures separately from comparisons, so a full composite can continue through all three legs. Run the composite without `OVERWRITE` afterwards to verify the regenerated expectations.

## Rules

- Prove a runtime fix before recording output. Use fail-before and pass-after in `tests/e2e-usage-pure/`. Only a fixture can lock text in a body that never runs. Runtime tests pass without exercising that code.
- Read every changed output with its input and specification. Challenge both the old expectation and the new result. Fix wrong output in the emitter. Preserve an existing failing input and add a sibling for a different shape.
- Lock usage fixes in both `usage-global` and `usage-pure`. Investigate a typed receiver with no injection before accepting it.
- Justify each sidecar by its actual divergence. [Unplugin's accepted classes](../../packages/core-js-unplugin/AGENTS.md) cover differences beyond formatting, which `tests/unplugin/structural.mjs` already normalizes.

## Making a claim observable

- Exercise the exact route, including nesting and whether a receiver may be reread. Verify that breaking the deciding predicate changes the observation.
- Use features the targets and mode actually inject. Check `packages/core-js-compat/src/data.mjs`. A stage-gated method may add nothing even when its receiver pulls in the whole family.
- To show inference, choose a method shared across receiver families. Use `at` or `includes` for arrays and strings, or `forEach` or `map` for arrays and iterators. Iterator methods stay native in pure, so keep the array/string discriminators there even if they repeat.
- Use a different method per line in multi-line fixtures except for the pure discriminator case above. In `usage-global`, compare **import sets** before and after breaking the predicate. Changing the input text alone fails the snapshot because the source is printed verbatim.
- Check every module a line pulls in, including defaults, helpers and fallbacks. One positive can mask a negative on the same proxy family even with different method names. Only the subject of the claim may repeat.
- Give a row its own object if storing, handing out or destructuring a shared literal could widen the receiver for other rows.

## Naming and splitting

- Name the directory after the shape or negative it pins. Replace bug-based names when fixing the behavior.
- Start every new or edited `input.mjs` with a comment block stating the pattern, expected injection and why. It is mirrored into the outputs. A few lines usually suffice. Omit helper names, line numbers and issue IDs. Leave untouched fixtures alone.
- One fixture covers one claim and its boundary, including negatives. Limit `input.mjs` to **30 physical lines**, including comments and blanks. Generated outputs have no such limit.
- Split independent claims even below the limit if they share mutable setup or mask imports. Keep the existing directory layout and duplicate minimal setup in sibling fixtures. Keep each split's expected files and regenerate every leg. Never pack statements, hide cases in shared inputs or drop coverage.
- Only an indivisible behavior such as a required nesting depth warrants a longer input. Put `// fixture-size: 54 -- <reason>` on line one, substituting the required integer ceiling (including that line) and what splitting would stop testing. Keep the specification immediately below it. The collector rejects malformed, missing, exceeded and obsolete exceptions even during regeneration.
- TypeScript inputs must pass `tsc`. Mark each deliberate rejection with `// @ts-expect-error <why>` above it. Use `export {}` for module semantics. See `tests/polyfill-provider/tsc-validity.mjs` for the checking context.
