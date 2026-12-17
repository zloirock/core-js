import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The outer loop yields the row, but destructuring runs its own iterator.
// The yielded array needs at even though the row stores a string.
const row = ['abc'];
row[Symbol.iterator] = function* () {
  yield [7];
};
for (const [value] of [row]) use(value.at(0));