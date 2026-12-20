import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Probed nav passed as an argument to a `super.of(...)` static call retains its guard inside
// `_Array$of.call(this, ...)`.
_globalThis.ctorBox = {
  n: 4
};
class WithSuper extends Array {
  static make() {
    return _Array$of.call(this, null == _globalThis.window ? void 0 : _self.ctorBox.n);
  }
}
export const superStatic = WithSuper.make().length;