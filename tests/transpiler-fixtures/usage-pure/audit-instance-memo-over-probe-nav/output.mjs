import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
var _ref, _ref2, _ref3, _ref4;
// an INSTANCE dispatch memoizes its receiver, and when that receiver is a proxy nav carrying the
// environment probe (`globalThis.window?.self`) the memo has to hold the COLLAPSED value: spelled
// raw it reads `.window` off the ponyfill and then the next hop off undefined. the keys re-hang
// INSIDE the alternate, where the ponyfill leaf is always defined.
export const memoOverProbe = null == (_ref = null == _globalThis.window ? void 0 : _self.Array) ? void 0 : _flatMaybeArray(_ref.prototype);
export const memoOverProbeCall = null == (_ref2 = null == _globalThis.window ? void 0 : _self.Array) ? void 0 : _flatMaybeArray(_ref2.prototype).call([[1]]);
export const memoTwoKeys = null == (_ref3 = null == _globalThis.window ? void 0 : _self.Array) ? void 0 : _includesMaybeArray(_ref3.prototype);
// the same nav with no instance tail keeps the plain guarded read
export const plainRead = null == _globalThis.window ? void 0 : _self.Array?.prototype;
// NEGATIVE: a SEAL between the keys and the nav ends the chain - the read above it is the source's
// own throw, so the keys stay OUTSIDE the guard
export const sealedKeys = null == (_ref4 = (null == _globalThis.window ? void 0 : _self.Array).prototype) ? void 0 : _flatMaybeArray(_ref4);
// NEGATIVE: no probe and no optional hop - the nav collapses whole and no guard is built
export const noProbe = _flatMaybeArray(_self.Array.prototype);