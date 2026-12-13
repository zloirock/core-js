// `WeakSet#add()` returns a `WeakSet`, so direct chained `.at(0)` injects no array/string polyfill.
new WeakSet().add(x).has(x);
new WeakSet().add(x).at(0);
