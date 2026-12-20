import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _toFixedMaybeNumber from "@core-js/pure/actual/number/instance/to-fixed";
import _Number$MAX_SAFE_INTEGER from "@core-js/pure/actual/number/max-safe-integer";
var _ref, _ref2;
// Three optional static-call shapes with trailing instance calls:
// - `bareCtorStatic` and `seqStaticCall` keep the `null == ... ? void 0 : ...` guard on `window`;
// - `aliasStaticCall` erases the guard for defined `g = globalThis` and folds `(w = g, _Array$from)`.
let w;
let v;
let c = 0;
const g = _globalThis;
export const bareCtorStatic = null == _globalThis.window ? void 0 : _toFixedMaybeNumber(_Number$MAX_SAFE_INTEGER).call(_Number$MAX_SAFE_INTEGER, 1);
export const aliasStaticCall = _includesMaybeArray(_ref = (w = g, _Array$from)([1])).call(_ref, 1);
export const seqStaticCall = null == (c++, v = _globalThis.window) ? void 0 : _atMaybeArray(_ref2 = _Array$of(5)).call(_ref2, 0);