import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _Array$of from "@core-js/pure/actual/array/of";
import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _self from "@core-js/pure/actual/self";
var _ref, _ref2, _ref3;
// A kept chain-assign value collapses its proxy hops to `_self` across instance calls, getters,
// optional chains, static claims, and unpolyfilled member reads (`(k = _self).Headers`).
let k;
export const instanceCall = _atMaybeArray(_ref = (k = _self).Array.prototype).call(_ref, 0);
export const instanceGet = _atMaybeArray((k = _self).Array.prototype);
export const vestigialOptional = _atMaybeArray(_ref2 = (k = _self).Array.prototype).call(_ref2, 0);
export const name = _nameMaybeFunction(_atMaybeArray(_ref3 = (k = _self).Array.prototype).call(_ref3, 0));

// static claim reads the same collapsed value
export const staticClaim = (k = _self, _Array$of);
// unpolyfilled leaf still collapses the proxy hops inside the kept assignment to `_self`
export const unponyfilledHop = (k = _self).Headers;