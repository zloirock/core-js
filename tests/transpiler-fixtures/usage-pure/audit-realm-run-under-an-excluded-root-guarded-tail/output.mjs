import _self from "@core-js/pure/actual/self";
// With `es.global-this` excluded, `globalThis.self` lands on `_self`, while the optional `.window?.`
// probe stays preserved (`_self.window?.customProp`) so window-less hosts do not throw.
export const deleteRun = delete _self.window;
export const guardedTail = _self.window?.customProp;