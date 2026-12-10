import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Class `extends` heritage clause over a probed nav preserves the guard inside parens.
_globalThis.ctorBox = {
  Ctor: class {
    constructor(v) {
      this.k = v ?? 'c';
    }
  }
};
class Extended extends (null == _globalThis.window ? void 0 : _self.ctorBox.Ctor) {}
export const heritage = new Extended().k;