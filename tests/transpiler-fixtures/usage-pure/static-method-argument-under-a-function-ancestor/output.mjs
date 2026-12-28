import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The ancestor is a function declared in the file that uses neither the instance nor
// `new.target`, so every caller of the static method stays visible. The one call passes `true`:
// the key is `at`, and the array `at` helper is taken.
function Base() {}
class C extends Base {
  static last(c) {
    var _ref;
    return _atMaybeArray(_ref = [1]).call(_ref, -1);
  }
}
new C();
export const r = C.last(true);