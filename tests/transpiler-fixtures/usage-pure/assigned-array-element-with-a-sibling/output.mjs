import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref, _ref2;
// The sibling belongs to the element pattern, not the surrounding
// array. Extract the method and keep the following property read.
const list = [{
  values: [1, 2],
  x: 1
}];
let at, x;
[_ref] = list, {
  values: _ref2 = []
} = _ref, at = _atMaybeArray(_ref2), {
  x
} = _ref;
use(at.call([1, 2], -1), x);