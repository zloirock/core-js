import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
// The function defaults its receiver to Array.prototype and binds at and flat in its body. The caller observes
// the returned pair's length.
export const b2 = (() => {
  function f(_ref = Array.prototype) {
    let at = _atMaybeArray(_ref);
    let flat = _flatMaybeArray(_ref);
    return [at, flat];
  }
  return f().length;
})();
export const r = [b2];