import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
var _nativeArray$from = (_globalThis.Array || {}).from;
// The direct call constructs Lists. The borrowed call looks up from on its own receiver.
class Lists extends Array {
  static make() {
    var _ref;
    return _Array$from.call.call((_ref = this.from) === _nativeArray$from && (_ref !== void 0 || typeof this === "function") ? _Array$from : _ref, this, [4]);
  }
}
const other = {
  from() {
    return this === other && 83;
  }
};
export const result = [Lists.make() instanceof Lists, Lists.make.call(other)];