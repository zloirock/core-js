import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// The outer var K supplies the at key even though the namespace declares its own K.
var K = 'at';
namespace N {
  var K = 'x';
}
export const r = _atMaybeArray(_ref = [1, 2, 3]).call(_ref, 0);