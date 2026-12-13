// `WeakMap#set()` returns a `WeakMap`, so direct chained `.at(0)` injects no array/string polyfill.
new WeakMap().set(k, v).has(k);
new WeakMap().set(k, v).at(0);
