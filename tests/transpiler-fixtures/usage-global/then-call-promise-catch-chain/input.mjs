// `Promise#catch()` returns a `Promise`, so direct chained `.at(0)` injects no array/string polyfill.
Promise.resolve().catch(fn).then(g);
Promise.resolve().catch(fn).at(0);
