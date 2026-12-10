import _Array$from from "@core-js/pure/actual/array/from";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
var _ref;
// Alias-chain narrowing (`const from = Array.from` -> Array) combines with inner-chain detection:
// `arr?.slice?.(0)?.includes('x')` narrows both hops to Array (`_sliceMaybeArray` and `_includesMaybeArray`).
const from = _Array$from;
const arr = from('xy');
const out = null == arr || null == (_ref = _sliceMaybeArray(arr)?.call(arr, 0)) ? void 0 : _includesMaybeArray(_ref).call(_ref, 'x');
export { out };