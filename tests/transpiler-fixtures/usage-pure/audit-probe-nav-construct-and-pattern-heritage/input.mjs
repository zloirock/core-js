// Class `extends` heritage clause over a probed nav preserves the guard inside parens.
globalThis.ctorBox = {
  Ctor: class {
    constructor(v) {
      this.k = v ?? 'c';
    }
  },
};
class Extended extends (globalThis.window?.self.ctorBox.Ctor) {}
export const heritage = new Extended().k;
