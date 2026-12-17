import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// The getter supplies both methods. Read them once from its result
// without wrapping the same pair again in the function body.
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
    return (_ref => {
      return _ref == null ? _ref : {
        get at() {
          return _atMaybeArray(_ref);
        },
        get includes() {
          return _includesMaybeArray(_ref);
        }
      };
    })(flag ? [1] : [2]);
  }
}) {
  return [at, includes];
}
use(read());