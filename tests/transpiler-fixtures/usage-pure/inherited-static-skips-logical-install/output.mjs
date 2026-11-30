import _globalThis from "@core-js/pure/actual/global-this";
import _RangeError$isError from "@core-js/pure/actual/range-error/is-error";
// Skipping the logical assignment leaves the optional RangeError.isError call dependent on its ponyfill.
export function read(install) {
  var _ref;
  if (install) Error.isError ??= () => 17;
  return ((_ref = _globalThis) == null ? void 0 : (_ref = _ref.RangeError, !("isError" in _ref) ? {
    isError: _RangeError$isError
  } : _ref))?.isError(0);
}
export const result = read(false);