// `Set#difference()` returns a `Set`, so direct chained `.at(0)` injects no array/string polyfill.
new Set([1, 2]).difference(new Set([2])).has(1);
new Set([1, 2]).difference(new Set([2])).at(0);
