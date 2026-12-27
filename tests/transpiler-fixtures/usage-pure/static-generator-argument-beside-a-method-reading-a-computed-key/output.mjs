import _Array$from from "@core-js/pure/actual/array/from";
// A regular method reads a computed key of the instance, and its one call passes `size`, so the
// instance does not hand its class out. The static generator keeps its one visible call and gets the
// `Array.from` helper as a mirror of the argument.
class C {
  size = 2;
  get(key) {
    return this[key];
  }
  static *list({
    from
  }) {
    yield from([1]);
  }
}
const item = new C();
export const size = item.get('size');
export const first = C.list({
  from: _Array$from
}).next().value;