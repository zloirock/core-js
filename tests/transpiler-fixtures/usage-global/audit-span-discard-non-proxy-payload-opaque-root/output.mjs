import "<CWD>/packages/core-js/modules/es.object.to-string.js";
import "<CWD>/packages/core-js/modules/es.promise.constructor.js";
import "<CWD>/packages/core-js/modules/es.promise.catch.js";
import "<CWD>/packages/core-js/modules/es.promise.finally.js";
// Negative: an opaque call root `pick(Promise)` proves nothing about its return value, so
// `.self.Array.of(6)` injects nothing and only the surviving `Promise` argument injects its family.
function pick(x) {
  return x;
}
export const opaqueRoot = pick(Promise).self.Array.of(6);