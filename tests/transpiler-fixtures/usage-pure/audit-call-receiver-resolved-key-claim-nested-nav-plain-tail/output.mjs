import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// The guarded Object.keys result receives pop. Its argument contains a separate guarded Math.round read.
export const nestedNavPlainTail = null == _globalThis.window ? void 0 : _self.Object.keys({
  b: 2
}).pop(null == _globalThis.window ? void 0 : _self.Math.round(0.4));