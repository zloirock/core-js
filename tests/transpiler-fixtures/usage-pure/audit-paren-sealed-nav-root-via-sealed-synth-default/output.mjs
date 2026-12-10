import _globalThis from "@core-js/pure/actual/global-this";
import _Object$getPrototypeOf from "@core-js/pure/actual/object/get-prototype-of";
import _self from "@core-js/pure/actual/self";
// Parameter-default synth swap over a sealed probe emits the probe read ahead of the mirrored
// `{ getPrototypeOf: _Object$getPrototypeOf }` default literal.
export function viaSealedSynthDefault({
  getPrototypeOf: sp1
} = ((null == _globalThis.window ? void 0 : _self.window).Object, {
  getPrototypeOf: _Object$getPrototypeOf
})) {
  return sp1;
}