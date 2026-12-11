import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _mapMaybeArray from "@core-js/pure/actual/array/instance/map";
var _ref, _ref2, _ref3;
// Combined optional chain `arr.flat?.()?.map(x => x)` lowers to a conditional guard,
// and parenthesized trailing accesses (both optional `?.length` and eager `.length`)
// stay wrapped around that conditional so precedence is preserved.
const arr = [1, 2];
export const direct = null == (_ref = _flatMaybeArray(arr)?.call(arr)) ? void 0 : _mapMaybeArray(_ref).call(_ref, x => x);
export const trailingOptional = (null == (_ref2 = _flatMaybeArray(arr)?.call(arr)) ? void 0 : _mapMaybeArray(_ref2).call(_ref2, x => x))?.length;
export const trailingEager = (null == (_ref3 = _flatMaybeArray(arr)?.call(arr)) ? void 0 : _mapMaybeArray(_ref3).call(_ref3, x => x)).length;