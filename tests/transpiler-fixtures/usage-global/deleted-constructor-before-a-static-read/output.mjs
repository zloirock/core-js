import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.delete-property";
import "core-js/modules/es.array.from";
import "core-js/modules/es.function.name";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// Removing the constructor must leave the later access throwing.
function clear(root) {
  Reflect.deleteProperty(root || {}, 'Array');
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