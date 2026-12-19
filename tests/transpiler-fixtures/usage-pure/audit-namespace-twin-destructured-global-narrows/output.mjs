import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _globalThis from "@core-js/pure/actual/global-this";
var _ref;
// The outer A is destructured from globalThis. Its Array.from call is independent of the namespace's local A.
const {
  Array: A
} = _globalThis;
namespace N {
  const A = 1;
}
export const r = _atMaybeArray(_ref = _Array$from([1])).call(_ref, 0);