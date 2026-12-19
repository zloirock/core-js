import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Rest stops pairing with the outer source while retaining the inner `= Array` default (`es.array.of`,
// unmasked by array-pattern syntax's `es.array.from`).
const read = (...[{
  inner: {
    of
  } = Array
} = {}]) => of;