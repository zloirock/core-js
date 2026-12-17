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
// Opening the inner binding must account for its own iterator write.
// It produces an array where the literal alone would suggest a string.
const inner = ['abc'];
inner[Symbol.iterator] = function* () {
  yield [7];
};
const [[value]] = [inner];
use(value.at(0));