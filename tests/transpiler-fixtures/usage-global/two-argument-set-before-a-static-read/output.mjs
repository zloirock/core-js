import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.set";
import "core-js/modules/es.array.from";
import "core-js/modules/es.function.name";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// With no third argument Reflect.set installs undefined.
// A static polyfill would hide the failure of the later read.
function clear(root) {
  Reflect.set(root || {}, 'Array');
}
clear(globalThis);
let A;
try {
  ({
    Array: A
  } = globalThis);
} finally {/* empty */}
export const r = (() => {
  try {
    return A.from([7]);
  } catch (error) {
    return error.name;
  }
})();