import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _mapMaybeArray from "@core-js/pure/actual/array/instance/map";
var _ref;
// Trailing optional member call `arr.flat?.()?.map(x => x)` chains two Array helpers inside
// a single nullish-guarded conditional expression.
const arr = [1, 2];
null == (_ref = _flatMaybeArray(arr)?.call(arr)) ? void 0 : _mapMaybeArray(_ref).call(_ref, x => x);