import _joinMaybeArray from "@core-js/pure/actual/array/instance/join";
import _at from "@core-js/pure/actual/instance/at";
// A callback writes through a key computed at run time. It can replace
// join with a function that returns an array, so at needs both families.
export function first() {
  function format(change) {
    var _ref;
    const keys = Object.keys({
      p: 1
    });
    change(keys);
    return _at(_ref = _joinMaybeArray(keys).call(keys, '/')).call(_ref, 0);
  }
  return format(keys => {
    const key = Object.keys({
      join: 1
    })[0];
    keys[key] = () => [7];
  });
}