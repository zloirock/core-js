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
// Replacing the iterator must not drop the method needed on its yielded string.
const row = ['abc', 0];
row[Symbol.iterator] = function* () {
  yield 'xyz';
  yield 7;
};
let method, tail;
({
  w: [{
    at: method
  }, tail]
} = {
  w: row
});
use(method.call('xyz', 1), tail);