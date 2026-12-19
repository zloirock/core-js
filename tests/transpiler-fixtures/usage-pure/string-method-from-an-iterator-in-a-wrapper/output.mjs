import _at from "@core-js/pure/actual/instance/at";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
var _ref, _ref2, _ref3;
// Replacing the iterator must not drop the method needed on its yielded string.
const row = ['abc', 0];
row[_Symbol$iterator] = function* () {
  yield 'xyz';
  yield 7;
};
let method, tail;
({
  w: _ref
} = {
  w: row
});
[_ref2, _ref3] = _ref, method = _at(_ref2), tail = _ref3;
use(method.call('xyz', 1), tail);