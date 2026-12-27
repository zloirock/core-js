import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A write through a computed key on the instance reads nothing from it, so construction cannot
// reach the static method: the visible caller still narrows the key to `at`.
class C {
  constructor(options) {
    for (const key in options) this[key] = options[key];
  }
  static last(fromEnd) {
    var _ref;
    return _atMaybeArray(_ref = [1, 2]).call(_ref, -1);
  }
}
new C({
  size: 1
});
export const last = C.last(true);