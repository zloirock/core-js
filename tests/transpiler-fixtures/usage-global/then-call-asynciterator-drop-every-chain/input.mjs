// `AsyncIterator#drop().every()` returns a `Promise`, so direct chained `.at(0)` injects no array/string polyfill.
AsyncIterator.from(x).drop(3).every(fn).then(g);
AsyncIterator.from(x).drop(3).every(fn).at(0);
