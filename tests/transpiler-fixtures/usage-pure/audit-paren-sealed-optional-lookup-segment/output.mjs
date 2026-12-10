import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _flatMapMaybeArray from "@core-js/pure/actual/array/instance/flat-map";
import _toFixedMaybeNumber from "@core-js/pure/actual/number/instance/to-fixed";
var _ref, _ref2, _ref3, _ref4, _ref5, _ref6, _ref7, _ref8;
// A paren-sealed lookup `(recv.m?.()?.n)(args)` closes its optional chain ahead of `.call`,
// whereas unsealed `recv.m?.()?.n(args)` and `sealedInnerCall` keep `.call` inside the guard.
// Babel 7, Babel 8, and unplugin all emit the same two-memo output without a sidecar.
const getArr = () => [1, [2]];
export const sealedLookup = (null == (_ref = _flatMaybeArray(_ref2 = getArr())?.call(_ref2)) ? void 0 : _flatMapMaybeArray(_ref)).call(_ref, x => x);
export const sealedLookupTyped = (null == (_ref3 = _atMaybeArray(_ref4 = getArr())?.call(_ref4, 0)) ? void 0 : _toFixedMaybeNumber(_ref3)).call(_ref3, 2);
export const unsealedTwin = null == (_ref5 = _flatMaybeArray(_ref6 = getArr())?.call(_ref6)) ? void 0 : _flatMapMaybeArray(_ref5).call(_ref5, x => x);
export const sealedInnerCall = null == (_ref7 = _flatMaybeArray(_ref8 = getArr())?.call(_ref8)) ? void 0 : _flatMapMaybeArray(_ref7).call(_ref7, x => x);