// `Uint8Array` annotation narrows `x.at(-1)` (no `es.array.at`/`es.string.at`) and `x.values().toArray()`
// adds `es.iterator.to-array` without `es.array.values` or `web.dom-collections.values`.
function foo(x: Uint8Array) {
  x.at(-1);
  x.values().toArray();
}
