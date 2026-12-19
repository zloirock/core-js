import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// A `for`-init destructuring a native static (`Math.floor`) off a probed realm retains the guard
// and leaves the pattern intact.
let f2 = 0;
for (const {
  Math: {
    floor: viaForInitAnchor
  }
} = null == _globalThis.window ? void 0 : _self; f2 < 1; f2++) {
  void viaForInitAnchor;
}
export { f2 };