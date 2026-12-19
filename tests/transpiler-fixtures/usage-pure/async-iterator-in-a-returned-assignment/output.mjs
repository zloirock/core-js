import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _Symbol$asyncIterator from "@core-js/pure/actual/symbol/async-iterator";
var _ref, _ref2;
// An asynchronous iterator does not change the synchronous reads in this assignment.
const row = ['abc', [0]];
row[_Symbol$asyncIterator] = async function* () {
  yield 'xyz';
  yield [1];
};
let first, at, result;
result = ([_ref, _ref2] = row, first = _ref, at = _atMaybeArray(_ref2), row);
use(first, at, result === row);