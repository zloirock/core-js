import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
var _nativeArray$from = (_globalThis.Array || {}).from;
class Base extends Array {}
class Bag extends Base {
  static read() {
    var _ref;
    const from = (effect(), (_ref = this.from) === _nativeArray$from && (_ref !== void 0 || typeof this === "function") ? _Array$from : _ref);
    return from.call(this, [3]);
  }
}
export const result = Bag.read();