import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.get-own-property-symbols";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// Read the stored realm before binding the method. The native rest
// copy must exclude Array without a temporary array for the write.
const g = globalThis;
let from, rest;
({
  Array: {
    from
  },
  ...rest
} = g);
use(from, rest);