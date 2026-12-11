import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
var _ref, _ref2, _ref3, _ref4, _ref5;
// The right-hand side stores the array before the first default clears its binding.
// Read the iterator from that stored array, including when its name is destructured.
let array = [7];
let ignored, iterator;
_ref = {
  y: array
}, {
  x: ignored = array = null
} = _ref, {
  y: _ref2
} = _ref, null == _ref2 ? _ref2[""] : iterator = _getIteratorMethod(_ref2);
let other = [8];
let fallback, name;
_ref3 = {
  y: other
}, {
  x: fallback = other = null
} = _ref3, {
  y: _ref4
} = _ref3, null == _ref4 ? _ref4[""] : _ref5 = _getIteratorMethod(_ref4), name = _nameMaybeFunction(_ref5);
export { ignored, iterator, fallback, name };