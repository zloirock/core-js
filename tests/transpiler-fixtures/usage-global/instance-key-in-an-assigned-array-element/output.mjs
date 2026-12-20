import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The values property belongs to the record, not the array enclosing it.
// The default for values must not mask a supplied method.
const list = [{
  values: [1, 2]
}];
let at;
[{
  values: {
    at
  } = []
}] = list;
use(at.call([1, 2], -1));