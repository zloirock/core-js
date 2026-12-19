// `Set#entries().toArray()` narrows to `Array`, so chained `.at(0)` injects only `es.array.at` without `es.string.at`.
new Set([1, 2]).entries().toArray().at(0);
