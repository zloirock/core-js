import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref, _ref2;
// The values property belongs to the record, not the array enclosing it.
// The default for values must not mask a supplied method.
const list = [{
  values: [1, 2]
}];
let at;
[_ref] = list, {
  values: _ref2 = []
} = _ref, at = _atMaybeArray(_ref2);
use(at.call([1, 2], -1));