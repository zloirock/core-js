// `Array.fromAsync(x).catch(fn)` returns a Promise, so chaining `.at(0)` injects no `es.array.at` or `es.string.at`.
Array.fromAsync(x).catch(fn).at(0);
