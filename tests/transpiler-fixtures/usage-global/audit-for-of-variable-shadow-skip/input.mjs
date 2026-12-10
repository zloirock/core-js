// `for (const X of ...)` shadows globals inside the loop body: neither `es.map.*` nor `es.array.of` is injected.
for (const Map of items) { Map.groupBy([], x => x); }
for (const Array of items) { Array.of(1); }
