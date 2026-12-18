import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.namespace";
import "core-js/modules/es.reflect.delete-property";
import "core-js/modules/es.array.from";
import "core-js/modules/es.function.name";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// A fallback for the namespace still allows the native deletion to run.
const fallback = {
  deleteProperty(target, key) {
    return delete target[key];
  }
};
function clear(root) {
  (globalThis.Reflect || fallback).deleteProperty(root || {}, 'Array');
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