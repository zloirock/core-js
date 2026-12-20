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
// The result is the array itself. Keep iteration for the pattern when Babel lowers it.
const row = ['abc', 0];
row[Symbol.iterator] = function* () {
  yield 'xyz';
  yield [1];
};
let first, at, result;
result = [first, {
  at
}] = row;
use(first, at, result === row);