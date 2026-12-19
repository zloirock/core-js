import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Writing the skipped element leaves the second receiver intact.
// Its at still needs the array implementation.
const box = {
  q: [null, [7]]
};
box.q[0] = 0;
const {
  q: [, {
    at
  }]
} = box;
use(at);