import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// The Array declared in the namespace leaves the outer destructuring assignment bound to the global
// Array.from.
namespace N {
  export const Array: any = null;
}
let from;
from = _Array$from;
export const r = _atMaybeArray(_ref = from([1])).call(_ref, 0);