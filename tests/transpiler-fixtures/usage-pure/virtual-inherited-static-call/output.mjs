import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
var _nativeArray$from = (_globalThis.Array || {}).from;
class Base extends Array {
  static read() {
    var _ref;
    return _Array$from.call.call((_ref = this.from) === _nativeArray$from && (_ref !== void 0 || typeof this === "function") ? _Array$from : _ref, this, [1])[0];
  }
}
class Derived extends Base {
  static from() {
    return [9];
  }
}
export const result = [Base.read(), Derived.read()];