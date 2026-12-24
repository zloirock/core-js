import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// A retained computed read needs ordered extraction in the called function.
// Keep both prologues intact. The idle function reads includes from its default.
function read(_ref = void 0) {
  "use client";
  "use x";

  let _ref2 = false;
  let _ref3 = _ref === void 0 ? (_ref2 = true, [1, 2]) : _ref,
    {} = _ref3,
    {
      at
    } = _ref2 ? {
      "at": _atMaybeArray(_ref3)
    } : _ref3,
    {
      [(effect(), "length")]: size
    } = _ref3;
  return [at, size];
}
function idle({
  includes,
  [(effect(), "length")]: size
} = (_ref4 => {
  return {
    includes: _includesMaybeArray(_ref4),
    get length() {
      return _ref4.length;
    }
  };
})([1, 2])) {
  "use client";

  return [includes, size];
}
read();