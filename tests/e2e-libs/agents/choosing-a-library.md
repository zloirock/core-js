# Choosing a library

Read before adding a library to the corpus or replacing one.

Only headless computational libraries qualify: exercises run in Node without a DOM as well as in browsers, including IE11. A new library needs a distinct reason - on one of the axes below, or a specific provider case such as shadowed globals, indirect global reads, constructor forwarding or core-js version coexistence:

- topology - the size and shape of the module graph. Keep the small-modules, mid-sized-graph and monolith profiles represented
- phase - TypeScript sources, `isolatedModules`-clean and listed in `TS_SOURCE_PACKAGES`, so that unplugin's `pre` sees what `post` no longer does
- surface - polyfills the library's own frames reach that no library in the corpus does, measured against the union of the reference baselines, in `usage-pure` above all
- syntax - a form whose down-compiled output needs a polyfill the library never names itself. A spread or a `for-of` in a library that also names `Array.from` adds nothing

Limits of this suite:

- A module that is injected but never executed adds nothing, so the exercise has to drive the path that calls it
- A dynamic `import()` either fails UMD bundling (Rollup rejects code splitting for `format: 'umd'`) or survives into the output and is rejected by `scripts/assert-es5.mjs`
- Raw decorators are not supported by the current build chain: `babel.mjs` enables only `@babel/preset-env` and `@babel/plugin-transform-typescript` (no decorator plugin), and most published JS packages already ship decorators compiled away

A candidate is also screened for what only IE11 sees: `ie11-only-failures.md` next to this file.
