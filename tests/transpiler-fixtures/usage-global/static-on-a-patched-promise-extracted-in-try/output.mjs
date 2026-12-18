import "core-js/modules/es.promise.try";
// The computed install does not request the module on its own.
// The call after destructuring requires es.promise.try.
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