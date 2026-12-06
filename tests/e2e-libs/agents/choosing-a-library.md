# Choosing a library

Read before adding a library to the corpus or replacing one.

Only headless computational libraries qualify: core-js cannot make DOM or stream code run on IE11. A new one needs a reason on an axis:

- topology - the size and shape of the module graph. Keep the small-modules, mid-sized-graph and monolith profiles represented
- phase - TypeScript sources, `isolatedModules`-clean and listed in `TS_SOURCE_PACKAGES`, so that unplugin's `pre` sees what `post` no longer does
- surface - polyfills the library's own frames reach that no library in the corpus does, measured against the union of the reference baselines, in `usage-pure` above all
- syntax - a form whose down-compiled output needs a polyfill the library never names itself. A spread or a `for-of` in a library that also names `Array.from` adds nothing

What cannot earn a place:

- A module that is injected but never executed adds nothing, so the exercise has to drive the path that calls it
- A dynamic `import()` survives into the UMD bundle, and the ES5 gate rejects it
- Decorators are compiled away before a package is published

A candidate is also screened for what only IE11 sees: `ie11-only-failures.md` next to this file.
