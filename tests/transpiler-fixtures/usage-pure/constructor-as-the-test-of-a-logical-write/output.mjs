import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// With && the write targets out. Keep the polyfills for Array.from and
// Array.prototype.at. The same direct read still gets both with ||,
// even though the wrapper then replaces Array.from.
const out = {};
function configure(flag) {
  (flag && out).from = () => 'str';
}
configure(Array);
export const result = _atMaybeArray(_ref = _Array$from([7])).call(_ref, 0);