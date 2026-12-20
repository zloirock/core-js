import _Error$isError from "@core-js/pure/actual/error/is-error";
import _globalThis from "@core-js/pure/actual/global-this";
var _nativeError$isError = (_globalThis.Error || {}).isError;
// A saved method must read isError on the actual receiver.
class CustomError extends Error {
  static check(value) {
    var _ref;
    return _Error$isError.call.call((_ref = this.isError) === _nativeError$isError && (_ref !== void 0 || typeof this === "function") ? _Error$isError : _ref, this, value);
  }
}
const check = CustomError.check;
const other = {
  get isError() {
    return function () {
      return this === other && 99;
    };
  }
};
export const result = check.call(other, 0);