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
// The second step observes the method assigned by the first step.
const box = {
  rows: [[7], 0]
};
let method, tail;
box.rows[Symbol.iterator] = function* () {
  yield {
    at: () => 99
  };
  use(typeof method);
  yield 1;
};
({
  rows: [{
    at: method
  }, tail]
} = box);
use(method, tail);