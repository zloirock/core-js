import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// The getter runs the effect once before returning the array.
// Both methods come from this array, including on a second pass.
function key() {
  observe();
  return 'row';
}
function read({
  [key()]: {
    at,
    includes
  }
} = {
  get row() {
    return log(), (_ref => {
      return {
        get at() {
          return _atMaybeArray(_ref);
        },
        get includes() {
          return _includesMaybeArray(_ref);
        }
      };
    })([value]);
  }
}) {
  return [at, includes];
}
use(read());