import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.push";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A string key named Symbol.iterator keeps ordinary array iteration.
const log = [];
let method, tail;
const row = [[7], 0];
row['Symbol.iterator'] = function* () {
  yield {
    at() {
      return 7;
    }
  };
  log.push(typeof method);
  yield 9;
};
({
  w: [{
    at: method
  }, tail]
} = {
  w: row
});
use([typeof method, tail, log]);