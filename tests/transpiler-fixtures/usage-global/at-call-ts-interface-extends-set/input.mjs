// `MySet extends Set<number>` narrows `x.keys().toArray()` to `es.iterator.to-array`
// without `es.array.keys` or `web.dom-collections.keys`.
interface MySet extends Set<number> {
  custom(): void;
}

function foo(x: MySet) {
  x.keys().toArray();
}
