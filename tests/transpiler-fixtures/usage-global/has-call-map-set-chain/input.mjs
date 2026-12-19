// `Map#set()` returns a `Map`, so direct chained `.at(0)` injects no array/string polyfill.
new Map().set(k, v).has(k);
new Map().set(k, v).at(0);
