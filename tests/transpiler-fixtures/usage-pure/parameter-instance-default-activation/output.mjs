import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
// A caller mirror inside a parameter default owns the captured receiver in that activation when
// a non-literal leaf default (`at = fallback`) keeps extraction at the call site; native sibling
// getters close over that capture.
function methods({
  at = fallback,
  flat,
  length
}) {
  return [at, flat, length];
}
export function read(result = methods((_ref => {
  return {
    at: _atMaybeArray(_ref),
    get flat() {
      return _flatMaybeArray(_ref);
    },
    get length() {
      return _ref.length;
    }
  };
})([1, [2]]))) {
  return result;
}