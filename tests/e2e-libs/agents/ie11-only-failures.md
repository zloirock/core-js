# What only IE11 sees

Read before adding a library, updating a dependency of the corpus, or judging a cell that is red on IE11 alone.

Node, the stripped realm and the local browsers answer all of these with a native, so the cell is green everywhere until the browser leg on CI. Screen a new library and a dependency update by running the built cells in a `node:vm` realm given the IE11 shape before the bundle loads, in both a `usage-global` and a `usage-pure` cell.

- Typed arrays: IE11 has only `set` and `subarray`, and `usage-pure` cannot serve typed-array prototype methods or statics at all. In `usage-pure`, neither an exercise nor a library path it drives may route a typed array through any other method or static; indexing is fine
- RegExp: IE11 refuses the `d`, `s`, `u`, `v` and `y` flags, lookbehind, named groups and `\p{}`. The ES5 gate validates regex literals only, so a `new RegExp(source, flags)` reaches the engine as written. Only the global version installs the core-js wrapper, which emulates `s`, `y` and named groups
- Built-ins the code takes from the engine rather than from a name a provider can rewrite. An exercise must not assert through these, but may still drive them:
  - type detection through `Object.prototype.toString`, which the pure version may not patch: a pure `Map` answers `[object Object]`
  - a constructor taken off an instance's prototype: IE11's `Error` keeps `Error(number, description)`, so `new Error(message, { cause })` puts the options into the message
- `DOMException` is an interface object rather than a constructor in IE11, so a class extending it during module load throws unless a provider rewrote the reference or installed the global polyfill first
- A global read through an alias imported from another module is invisible to both providers, which analyse one module at a time
- The strip manifest is shared across the transpiler suites and Node e2e/unit stripped-realm legs, so widening it is not this suite's call alone, and non-configurable constants and well-known symbols cannot be stripped at all
