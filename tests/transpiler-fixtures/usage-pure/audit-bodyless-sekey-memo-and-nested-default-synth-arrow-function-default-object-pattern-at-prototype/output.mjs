import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The function defaults its receiver to Array.prototype and binds at in its body before returning it.
export const b1 = (() => {
  function f(_ref = Array.prototype) {
    let at = _atMaybeArray(_ref);
    return at;
  }
  return typeof f();
})();
export const r = [b1];