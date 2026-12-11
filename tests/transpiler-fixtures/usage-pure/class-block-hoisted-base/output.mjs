import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
var _nativeArray$of = (_globalThis.Array || {}).of;
// The base is captured at the extends clause, before the later alias write.
export function make() {
  {
    var Base = Array;
  }
  class List extends Base {
    static read() {
      return _Array$from.call(this, [1]);
    }
    static other() {
      var _ref;
      return _Array$of.call.call((_ref = this.of) === _nativeArray$of && (_ref !== void 0 || typeof this === "function") ? _Array$of : _ref, this, 2);
    }
  }
  Base = String;
  return List;
}