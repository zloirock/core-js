import "core-js/modules/es.error.cause";
import "core-js/modules/es.aggregate-error.constructor";
import "core-js/modules/es.promise.any";
// Read the native global once before binding Promise.any.
// The rest copy excludes Promise even when there is no computed key.
const {
  Promise: {
    any
  },
  ...rest
} = globalThis;
use(any, rest);