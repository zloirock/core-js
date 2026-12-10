import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref;
// A computed instance assignment evaluates its receiver, then the key, then the method read.
// Consuming the assignment expression locks that it still yields the unchanged receiver.
let m;
const res = ({} = arr, effectful(), m = _flatMaybeArray(arr), arr);
const probe = _includesMaybeArray(_ref = [1, 2]).call(_ref, 2);
export { res, m, probe };