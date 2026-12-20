// `Uint8Array#values().toArray()` narrows to `Array`, so chained `.at(0)` injects only `es.array.at` without `es.string.at`.
new Uint8Array([1, 2]).values().toArray().at(0);
