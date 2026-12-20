// `AsyncIterator#toArray()` returns a `Promise`, so direct chained `.at(0)` injects no array/string polyfill.
AsyncIterator.from(x).toArray().then(fn);
AsyncIterator.from(x).toArray().at(0);
