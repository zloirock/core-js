import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
var _ref, _ref2;
// A kept write of a call result keeps `?.window` in both the direct and dropped-hop
// forms so a nullish call yield or absent `window` still short-circuits.
const ca = () => _globalThis;
const ca2 = () => _globalThis;
let held, heldRoot;
export const writtenCall = null == (held = ca())?.window ? void 0 : _atMaybeArray(_ref = _Array$of(1)).call(_ref, 0);
export const renderedDrop = null == (heldRoot = ca2())?.window ? void 0 : _atMaybeArray(_ref2 = _Array$of(3)).call(_ref2, 0);
export { held, heldRoot };