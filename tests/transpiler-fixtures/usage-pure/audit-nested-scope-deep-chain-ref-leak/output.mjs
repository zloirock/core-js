import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// Nested function scopes keep their own temporary `_ref` declarations without
// leaking across scope boundaries.
function outer(x) {
  var _ref, _ref2, _ref3;
  const first = null == (_ref = null == (_ref2 = null == (_ref3 = x == null ? void 0 : _at(x).call(x, 0)) ? void 0 : _at(_ref3).call(_ref3, 0)) ? void 0 : _at(_ref2).call(_ref2, 0)) ? void 0 : _includes(_ref).call(_ref, 1);
  function inner(y) {
    var _ref4;
    return null == (_ref4 = y == null ? void 0 : _flatMaybeArray(y).call(y)) ? void 0 : (_findLastMaybeArray(_ref4) || 0).call(_ref4, Boolean);
  }
  return [first, inner(x)];
}