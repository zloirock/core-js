import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Object$getOwnPropertyDescriptor from "@core-js/pure/actual/object/get-own-property-descriptor";
var _nativeArray$from = _Object$getOwnPropertyDescriptor(_globalThis.Array || {}, "from");
// The direct call constructs Lists. The borrowed call looks up from on its own receiver.
class Lists extends Array {
  static make() {
    var _ref;
    return _Array$from.call.call(((_ref = this.from) === void 0 ? typeof this === "function" : typeof _ref === "function" && _nativeArray$from && _ref === _nativeArray$from.value) ? _Array$from : _ref, this, [4]);
  }
}
const other = {
  from() {
    return this === other && 83;
  }
};
export const result = [Lists.make() instanceof Lists, Lists.make.call(other)];