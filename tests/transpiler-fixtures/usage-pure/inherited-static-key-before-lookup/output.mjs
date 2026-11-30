import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _globalThis from "@core-js/pure/actual/global-this";
import _RangeError$isError from "@core-js/pure/actual/range-error/is-error";
// The key runs before the argument. A patch receives RangeError as this; the standard brand check ignores it.
const events = [];
function read(install) {
  var _ref;
  if (install) Error.isError = function () {
    return this === RangeError && 23;
  };
  return (_ref = _globalThis.RangeError, _pushMaybeArray(events).call(events, 'key'), !("isError" in _ref) ? {
    isError: _RangeError$isError
  } : _ref)["isError"]((_pushMaybeArray(events).call(events, 'arg'), 0));
}
export const result = [read(false), read(true), events];