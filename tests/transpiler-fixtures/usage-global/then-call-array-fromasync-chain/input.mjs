// `Array.fromAsync()` returns a `Promise`, so direct chained `.at(0)` injects no array/string polyfill.
Array.fromAsync(iter).then(fn);
Array.fromAsync(iter).at(0);
