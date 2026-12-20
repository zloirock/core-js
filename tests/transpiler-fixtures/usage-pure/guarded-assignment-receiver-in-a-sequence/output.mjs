import _Array$from from "@core-js/pure/actual/array/from";
import _at from "@core-js/pure/actual/instance/at";
import _values from "@core-js/pure/actual/instance/values";
// Read the receiver once, after the prefix and only on the taken
// branch. Its argument still needs the Array.from polyfill.
export function read(flag, getBox, items) {
  var _ref, _ref3, _ref2;
  let at, x;
  flag && (before(), _ref = getBox(_Array$from(items)), {
    data: _ref2 = []
  } = (_ref3 = _values(_ref)) === void 0 ? {} : _ref3, at = _at(_ref2), {
    x
  } = _ref, after(), 0);
  return [at, x];
}