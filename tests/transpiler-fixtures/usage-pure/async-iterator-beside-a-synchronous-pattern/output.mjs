import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _Symbol$asyncIterator from "@core-js/pure/actual/symbol/async-iterator";
var _ref, _ref2;
// The synchronous pattern still selects an array from the first position.
const row = [[7], 0];
row[_Symbol$asyncIterator] = async function* () {
  yield [9];
};
let method, tail;
({
  w: [_ref, _ref2]
} = {
  w: row
});
method = _atMaybeArray(_ref);
tail = _ref2;
use(method, tail);