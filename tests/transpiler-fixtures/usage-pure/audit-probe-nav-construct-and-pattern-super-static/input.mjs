// Probed nav passed as an argument to a `super.of(...)` static call retains its guard inside
// `_Array$of.call(this, ...)`.
globalThis.ctorBox = {
  n: 4,
};
class WithSuper extends Array {
  static make() {
    return super.of(globalThis.window?.self.ctorBox.n);
  }
}
export const superStatic = WithSuper.make().length;
