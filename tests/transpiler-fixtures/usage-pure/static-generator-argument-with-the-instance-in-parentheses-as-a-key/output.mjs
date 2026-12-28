import _Array$from from "@core-js/pure/actual/array/from";
// The instance stands in parentheses as the key of a read on another object, which hands the class
// nowhere. The static generator keeps its one visible call and gets the `Array.from` helper as a
// mirror of the argument.
class C {
  constructor(seen) {
    this.known = seen[this];
  }
  static *list({
    from
  }) {
    yield from([1]);
  }
}
new C({});
export const first = C.list({
  from: _Array$from
}).next().value;