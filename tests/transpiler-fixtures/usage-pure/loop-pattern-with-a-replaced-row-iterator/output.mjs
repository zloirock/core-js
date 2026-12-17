import _at from "@core-js/pure/actual/instance/at";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// The outer loop yields the row, but destructuring runs its own iterator.
// The yielded array needs at even though the row stores a string.
const row = ['abc'];
row[_Symbol$iterator] = function* () {
  yield [7];
};
for (const [value] of [row]) use(_at(value).call(value, 0));