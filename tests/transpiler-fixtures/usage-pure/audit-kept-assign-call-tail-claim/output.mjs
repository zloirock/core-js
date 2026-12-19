import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
var _ref;
// A claimable static method inside a kept-assign call tail claims inside the outer guard's
// branch (`_Array$from`), matching the plain navigation control (`globalThis.self.Array.of(4)`
// -> `_Array$of(4)`).
let k;
export const keptFrom = null == (k = _globalThis.window) ? void 0 : _atMaybeArray(_ref = _Array$from([4])).call(_ref, 0);
// control: the same navigation claims a polyfilled static directly when nothing captures it
export const liveOf = _Array$of(4);