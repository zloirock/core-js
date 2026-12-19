import _at from "@core-js/pure/actual/instance/at";
import _values from "@core-js/pure/actual/instance/values";
// The outer values read must leave the inner fallback in control
// of the receiver. The supplied data can be a string or an array.
export function read(box) {
  var _ref2, _ref;
  let at;
  ({
    data: _ref = []
  } = (_ref2 = _values(box)) === void 0 ? {} : _ref2);
  at = _at(_ref);
  return at;
}