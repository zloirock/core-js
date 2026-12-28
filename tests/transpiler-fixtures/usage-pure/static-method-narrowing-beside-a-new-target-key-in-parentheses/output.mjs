import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The constructor calls the static method `other` off `new.target`, and the key stands in
// parentheses. Only `other` is reached that way, so the one visible call of `last` still narrows
// the key to `at`: the array `at` helper is taken.
class C {
  constructor() {
    new.target['other']();
  }
  static other() {}
  static last(fromEnd) {
    var _ref;
    return _atMaybeArray(_ref = [1, 2]).call(_ref, -1);
  }
}
new C();
export const last = C.last(true);