import _at from "@core-js/pure/actual/instance/at";
import _Symbol$asyncIterator from "@core-js/pure/actual/symbol/async-iterator";
var _ref, _ref2;
// Only the async iterator changes. The synchronous pattern can still read the array directly.
const row = ['abc', [0]];
const [alias] = [row];
row[_Symbol$asyncIterator] = async function* () {
  yield 'xyz';
  yield [1];
};
let first, at, result;
result = ([_ref, _ref2] = alias, first = _ref, at = _at(_ref2), alias);
use(first, at, result === row);