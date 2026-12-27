import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The constructor calls the static method `other` through `new.target`. The method with the
// empty name is not reached that way, so its one visible call still narrows the key to `at`:
// the array `at` helper is taken.
class C {
  constructor() {
    new.target.other();
  }
  static other() {}
  static ''(fromEnd) {
    var _ref;
    return _atMaybeArray(_ref = [1, 2]).call(_ref, -1);
  }
}
new C();
export const last = C[''](true);