import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.try";
import "core-js/modules/es.global-this";
// The key parameter always names Promise. Keep the write and the later
// call on the same constructor when extracting it across a try statement.
(function (root, key) {
  root[key].try = () => 'user';
})(globalThis, 'Promise');
let P;
try {
  ({
    Promise: P
  } = globalThis);
} finally {/* empty */}
export const r = P.try(() => 7);