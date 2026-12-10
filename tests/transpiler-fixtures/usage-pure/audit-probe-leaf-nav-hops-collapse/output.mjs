import _self from "@core-js/pure/actual/self";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// Deep proxy navigations under `globalThis.self` or `globalThis.window.self` collapse the realm
// hops directly onto `_self` (or `_Symbol$iterator` for a claimed static leaf), preserving only
// trailing non-realm optionals like `_self.Array?.prototype`.
export const probeLeafRead = _self.WeakRef;
export const probeLeafClaim = _Symbol$iterator;
export const probeLeafTail = _self.Array?.prototype;
export const plainDeepNav = _self.customKey;
export const firstHopProbe = _self.BigInt;