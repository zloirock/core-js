import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
// Only the reader is passed. The unused writer must not make at
// on the result of slice request the string implementation.
export function first() {
  function format(change) {
    var _ref;
    const keys = Object.keys({
      p: 1
    });
    change(keys);
    return _atMaybeArray(_ref = _sliceMaybeArray(keys).call(keys, 0, 3)).call(_ref, 0);
  }
  function patch(keys) {
    keys.slice = () => 'xy';
  }
  function check(keys) {
    return keys.length;
  }
  return format(check);
}