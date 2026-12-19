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
// The array iterator supplies an array in place of the literal string.
// The method read cannot rely on the string family alone.
const source = ['abc'];
source[Symbol.iterator] = function* () {
  yield [7];
};
const [value] = source;
use(value.at(0));