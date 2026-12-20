import _at from "@core-js/pure/actual/instance/at";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// The array iterator supplies an array in place of the literal string.
// The method read cannot rely on the string family alone.
const source = ['abc'];
source[_Symbol$iterator] = function* () {
  yield [7];
};
const [value] = source;
use(_at(value).call(value, 0));