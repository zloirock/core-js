import _Array$from from "@core-js/pure/actual/array/from";
// The constructor calls the static method `helper` through `new.target`. Only `helper` is
// reached that way, so `read` keeps its one visible call and its parameter is `Array`:
// `source.from` takes the `Array.from` helper.
class C {
  constructor() {
    new.target.helper();
  }
  static helper() {}
  static read(source) {
    return _Array$from([1]);
  }
}
new C();
export const list = C.read(Array);