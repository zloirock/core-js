import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// Chained optional member access `a?.b?.includes(1)` injects the `.includes` polyfills.
a?.b?.includes(1);