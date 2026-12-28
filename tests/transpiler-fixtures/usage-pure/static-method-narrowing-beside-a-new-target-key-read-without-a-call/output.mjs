import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The constructor reads the static method `helper` off `new.target` without calling it. Only
// `helper` is reached that way, so the one visible call of `last` still narrows the key to `at`:
// the array `at` helper is taken.
class C {
  constructor() {
    this.ready = Boolean(new.target.helper);
  }
  static helper() {}
  static last(fromEnd) {
    var _ref;
    return _atMaybeArray(_ref = [1, 2]).call(_ref, -1);
  }
}
new C();
export const last = C.last(true);