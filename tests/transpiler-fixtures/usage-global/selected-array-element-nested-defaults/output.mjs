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
// Both defaults belong to the selected array element. Read the computed key once,
// then supply at and finish the outer pattern on the same element.
const [{
  a: {
    b: {
      [(effect(), "c")]: value,
      at
    } = {}
  } = {},
  d
}] = [flag ? row : other];
use(value, at, d);