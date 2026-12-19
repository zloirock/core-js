// `Iterator#toAsync().toArray()` returns a `Promise`, so direct chained `.at(0)` injects no array/string polyfill.
Iterator.from(x).toAsync().toArray().then(fn);
Iterator.from(x).toAsync().toArray().at(0);
