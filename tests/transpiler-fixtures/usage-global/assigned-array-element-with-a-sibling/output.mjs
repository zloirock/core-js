import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The sibling belongs to the element pattern, not the surrounding
// array. Extract the method and keep the following property read.
const list = [{
  values: [1, 2],
  x: 1
}];
let at, x;
[{
  values: {
    at
  } = [],
  x
}] = list;
use(at.call([1, 2], -1), x);