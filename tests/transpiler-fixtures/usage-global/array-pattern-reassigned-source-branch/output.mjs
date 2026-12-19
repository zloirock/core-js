import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A conditional write can replace the array held by an alias before a nested pattern reads it.
// Global usage collects `Array.of` from the conditional branch independently of array-pattern syntax.
let viaBranch = [Object];
if (c) viaBranch = [Array];
const [{
  of
}] = viaBranch;
export const conditionalWrite = of(1);