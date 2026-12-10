import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// Parenthesized optional member call `(arr?.includes)(1)` still injects the `.includes` polyfills.
(arr?.includes)(1);