# Writing an exercise

Read before writing or changing an exercise or one of its checks.

- One deterministic exercise per library, exporting `run()` that returns (or resolves to) `{ checks }`. Its header states what the exercise drives and what it avoids
- The library's own code has to reach for what the target lacks; an exercise reaching for it on the library's behalf tests Babel's helpers instead. Judge a check by which frame makes the call: a library call such as `from(new Set(...))` counts, `[...new Set(...)]` does not
- Two quiet forms of the same mistake: a built-in handed as a value to a call the provider cannot resolve, as in `.map(Number)` on what a library returned, imports the whole namespace, and a field of the exercise named like a core-js instance method (`at`) is read as one
- A drifted snapshot prints the module each entry was injected into, and one injected only under `exercises/` is owed to the exercise. The exception is a built-in the library reads off the global object instead of naming it: the application has to supply it, so the exercise does, and its header says which
- A check must redden under an identity implementation of the mechanism it names. Replace the operator, addon or serializer with one that hands its input back - a module with `export * from '<lib>'` plus one overridden name, imported in the exercise's place - and rerun: a check that stays green describes its input
- Checks assert version-robust invariants defined by the input or by the library's documented API, never totals observed from a run
- A collision between a library member and a core-js instance method is deliberate coverage: `usage-pure` rewrites those call sites, and the helper has to hand back the library's member
- `exercises/checks.mjs` is the comparison all exercises share, and its contract says what it compares: an exercise hands it JSON-like values. Both providers skip it, and the build fails on any injection attributed to it
- If a library reads `process.env.NODE_ENV`, import `./process-env.mjs` first so browser runs define `NODE_ENV: 'production'` (see its header)
- What an exercise may neither drive nor assert through because of IE11 is in `ie11-only-failures.md` next to this file
- An exercise spawns no processes: a child that hangs is killed alone, and nothing looks for what it started
