// `Promise.allKeyed()` returns a `Promise`, so direct chained `.at(0)` injects no array/string polyfill.
Promise.allKeyed(obj).then(fn);
Promise.allKeyed(obj).at(0);
