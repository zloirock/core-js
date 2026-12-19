import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
var _ref2, _ref4, _ref6;
// A wrapper element memo and direct wrapper dispatch both keep their TS cast,
// non-null, or satisfies wrapper as written.
declare const fallback: any;
const arr = [3, [1, 2]] as number[];
const viaDirectCast = _atMaybeArray(_flatMaybeArray(arr).call(arr) as any);
const viaDirectNonNull = _atMaybeArray(_flatMaybeArray(arr).call(arr)!);
const viaDirectSatisfies = _atMaybeArray(_flatMaybeArray(arr).call(arr) satisfies unknown);
const [_ref] = [_flatMaybeArray(arr).call(arr) as any];
const viaCast = (_ref2 = _atMaybeArray(_ref)) === void 0 ? fallback : _ref2;
const [_ref3] = [_flatMaybeArray(arr).call(arr)!];
const viaNonNull = (_ref4 = _atMaybeArray(_ref3)) === void 0 ? fallback : _ref4;
const [_ref5] = [_flatMaybeArray(arr).call(arr) satisfies unknown];
const viaSatisfies = (_ref6 = _atMaybeArray(_ref5)) === void 0 ? fallback : _ref6;
const viaFlatCast = _atMaybeArray(_flatMaybeArray(arr).call(arr) as any);
export { viaDirectCast, viaDirectNonNull, viaDirectSatisfies, viaCast, viaNonNull, viaSatisfies, viaFlatCast };