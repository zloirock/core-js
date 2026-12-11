import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Grouped calls on a guarded static or realm keep the method receiver and the source argument timing.
export const value = null == _globalThis.window ? void 0 : _Array$of.call?.(null, argument());
export const optional = log => (null == _globalThis.window ? void 0 : _self)?.box.m?.(log());
export const required = log => ((null == _globalThis.window ? void 0 : _self)?.getBox().m)(log());
export const computedRoot = log => ((null == (() => _globalThis.window)() ? void 0 : _self)?.getBox().m)(log());