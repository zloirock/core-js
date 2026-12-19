import _at from "@core-js/pure/actual/instance/at";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
var _ref, _ref2, _ref3;
// A write through the extracted alias changes which values the iterator yields.
const row = ['abc', [0]];
const [alias] = [row];
alias[_Symbol$iterator] = function* () {
  yield 'xyz';
  yield [1];
};
let first, at, result;
result = ([_ref, _ref2] = _ref3 = alias, first = _ref, at = _at(_ref2), _ref3);
use(first, at, result === row);