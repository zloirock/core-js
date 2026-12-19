import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map/constructor";
import _self from "@core-js/pure/actual/self";
// Prototype-method call through a sealed probe receiver swaps only the constructor sub-receiver
// ahead of `.prototype.has.call(...)`.
export const viaSealedProtoMethod = ((null == _globalThis.window ? void 0 : _self.window).Map, _Map).prototype.has.call(new _Map(), 5);