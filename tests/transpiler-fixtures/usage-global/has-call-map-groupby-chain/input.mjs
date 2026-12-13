// `Map.groupBy()` returns a `Map`, so direct chained `.at(0)` injects no array/string polyfill.
Map.groupBy([], x => x).has(k);
Map.groupBy([], x => x).at(0);
