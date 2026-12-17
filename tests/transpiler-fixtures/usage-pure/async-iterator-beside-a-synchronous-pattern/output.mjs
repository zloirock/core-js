import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _Symbol$asyncIterator from "@core-js/pure/actual/symbol/async-iterator";
var _ref, _ref2, _ref3;
// The synchronous pattern still selects an array from the first position.
const row = [[7], 0];
row[_Symbol$asyncIterator] = async function* () {
  yield [9];
};
let method, tail;
({
  w: _ref
} = {
  w: row
});
[_ref2, _ref3] = _ref, method = _atMaybeArray(_ref2), tail = _ref3;
use(method, tail);