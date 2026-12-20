// `(Promise?.foo)?.bar.includes(2)` substitutes the root to `_Promise` (dropping the dead `?.`
// on always-defined `_Promise`), guards `_Promise.foo`, and emits generic `_includes` for unknown `.bar`.
(Promise?.foo)?.bar.includes(2);
