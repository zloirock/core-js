import _Array$from from "@core-js/pure/actual/array/from";
// The constructor calls `helper` through `new.target`, and the subclass inherits that method from
// the same class, so construction reaches no other static and the visible call stays the only
// caller of `read`. Its argument is `Array`: the read inside takes the `Array.from` helper
// directly.
class Base {
  constructor() {
    new.target.helper();
  }
  static helper() {}
  static read(source) {
    return _Array$from([1]);
  }
}
class C extends Base {}
new C();
export const list = C.read(Array);