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
// The iterator belongs to the source even when the pattern reads another name.
const row = ['abc', [0]];
const alias = row;
row[Symbol.iterator] = function* () {
  yield 'xyz';
  yield [1];
};
let first, at, result;
result = [first, {
  at
}] = alias;
use(first, at, result === row);