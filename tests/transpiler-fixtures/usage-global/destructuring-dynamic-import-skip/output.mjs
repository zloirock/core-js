import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
// Awaiting a dynamic import keeps the module namespace as the destructuring receiver. The load and await need
// Promise support.
const {
  from
} = await import("./array-like.js");