import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Parenthesized `new` callee whose probed nav captures the root into `heldNew` keeps the store
// inside the guard test.
_globalThis.ctorBox = {
  Ctor: class {
    constructor(v) {
      this.k = v ?? 'c';
    }
  }
};
let heldNew;
export const newCalleeAssignRoot = new (null == (heldNew = _globalThis).window ? void 0 : _self.ctorBox.Ctor)('y').k;
export { heldNew };