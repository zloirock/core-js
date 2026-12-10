// Parenthesized `new` callee over a probed nav preserves the guard inside the `new (...)` parens.
globalThis.ctorBox = {
  Ctor: class {
    constructor(v) {
      this.k = v ?? 'c';
    }
  },
};
export const newCallee = new (globalThis.window?.self.ctorBox.Ctor)('x').k;
