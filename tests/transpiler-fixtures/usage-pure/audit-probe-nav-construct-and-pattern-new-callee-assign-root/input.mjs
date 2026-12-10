// Parenthesized `new` callee whose probed nav captures the root into `heldNew` keeps the store
// inside the guard test.
globalThis.ctorBox = {
  Ctor: class {
    constructor(v) {
      this.k = v ?? 'c';
    }
  },
};
let heldNew;
export const newCalleeAssignRoot = new ((heldNew = globalThis)?.window?.self.ctorBox.Ctor)('y').k;
export { heldNew };
