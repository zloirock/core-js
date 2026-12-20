import _globalThis from "@core-js/pure/actual/global-this";
import _RangeError$isError from "@core-js/pure/actual/range-error/is-error";
var _Error$isErrorWritten;
// Skipping the logical assignment leaves the optional RangeError.isError call dependent on its ponyfill.
export function read(install) {
  var _ref;
  if (install) {
    var _staticReceiver = Error;
    _staticReceiver.isError ?? (_staticReceiver.isError = () => 17, _Error$isErrorWritten = true);
  }
  return ((_ref = _globalThis) == null ? void 0 : (_ref = _ref.RangeError, !_Error$isErrorWritten ? {
    isError: _RangeError$isError
  } : _ref))?.isError(0);
}
export const result = read(false);