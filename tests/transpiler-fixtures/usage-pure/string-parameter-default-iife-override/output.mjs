import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// An overriding IIFE argument narrows to its own family while a closed no-arg call keeps the string default.
export const overridden = ((_ref = 'abc') => {
  let at = _atMaybeArray(_ref);
  return at;
})([1, 2]);
export const closed = ((_ref2 = 'abc') => {
  let includes = _includesMaybeString(_ref2);
  return includes;
})();