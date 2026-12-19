import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.function.name";
import "core-js/modules/es.global-this";
// Reading `.name` off a destructured built-in constructor (`Promise`) injects `es.function.name`
// independently of any sibling static `.name` read.
let ctorName;
({
  Promise: {
    name: ctorName
  }
} = globalThis);
export const ctorResidualName = typeof ctorName;