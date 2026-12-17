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
// The assignment moved out of a loop head must read the selected receiver.
// A fallback for the method itself is separate from the missing data slot.
let at;
for ({
  data: {
    at = 1
  } = []
} of [{
  data: 'xy'
}, {}]) use(at.call([1, 2], -1));