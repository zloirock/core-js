import _at from "@core-js/pure/actual/instance/at";
import _values from "@core-js/pure/actual/instance/values";
// The first read supplies the nested receiver. A queued rewrite of
// the same property must not erase the method or the following read.
export function read(box) {
  var _ref2, _ref3, _ref;
  let at, a, x;
  _ref = (_ref2 = _values(box)) === void 0 ? {} : _ref2, {
    a
  } = _ref, {
    data: _ref3 = []
  } = _ref, at = _at(_ref3);
  ({
    x
  } = box);
  return [at, a, x];
}