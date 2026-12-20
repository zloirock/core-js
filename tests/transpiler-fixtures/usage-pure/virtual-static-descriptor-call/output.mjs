import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
var _nativeArray$from = (_globalThis.Array || {}).from;
class Base extends Array {
  static read(n) {
    var _ref;
    return _Array$from.call.call((_ref = this.from) === _nativeArray$from && (_ref !== void 0 || typeof this === "function") ? _Array$from : _ref, this, [n])[0];
  }
}
class Derived extends Base {}
Object.defineProperty(Derived, "from", {
  value(xs) {
    return this === Derived ? [xs[0] + 1] : [];
  }
});
export const result = [Base.read(6), Derived.read(6)];