import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
import _at from "@core-js/pure/actual/instance/at";
// A callback can replace slice on the array returned by Object.keys.
// The replacement returns a string, so at needs both receiver families.
export function first() {
  function format(change) {
    var _ref;
    const keys = Object.keys({
      p: 1
    });
    change(keys);
    return _at(_ref = _sliceMaybeArray(keys).call(keys, 0, 3)).call(_ref, 0);
  }
  function patch(keys) {
    keys.slice = () => 'xy';
  }
  return format(patch);
}