import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Constructor mutations through proxy hops collapse `.self` / `.self.window` to `_self` and
// `.window` to `_globalThis` without importing constructor polyfills.
_globalThis.Set = function () {};
_self.Map = function () {};
_self.WeakSet = function () {};