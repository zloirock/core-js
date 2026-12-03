import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.get-own-property-symbols";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// Replacing a slot of the rest copy changes only that copy. The later
// method write belongs to the replacement, while Array.from stays available.
const source = {
  C: Array
};
const {
  ...copy
} = source;
(copy as any).C! = other;
copy.C.from = replacement;
export const result = Array.from([1]);