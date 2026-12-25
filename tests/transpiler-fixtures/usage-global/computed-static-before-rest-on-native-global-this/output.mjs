import "core-js/modules/es.error.cause";
import "core-js/modules/es.aggregate-error.constructor";
import "core-js/modules/es.promise.any";
// Read the native global before the key effect. Copy the remaining
// properties after the effect and exclude the constructor.
const {
  Promise: {
    [(effect(), 'any')]: any
  },
  ...rest
} = globalThis;
use(any, rest);