import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Parenthesized `new` callee over a probed nav preserves the guard inside the `new (...)` parens.
_globalThis.ctorBox = {
  Ctor: class {
    constructor(v) {
      this.k = v ?? 'c';
    }
  }
};
export const newCallee = new (null == _globalThis.window ? void 0 : _self.ctorBox.Ctor)('x').k;