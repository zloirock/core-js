import _at from "@core-js/pure/actual/instance/at";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// Opening the inner binding must account for its own iterator write.
// It produces an array where the literal alone would suggest a string.
const inner = ['abc'];
inner[_Symbol$iterator] = function* () {
  yield [7];
};
const [[value]] = [inner];
use(_at(value).call(value, 0));