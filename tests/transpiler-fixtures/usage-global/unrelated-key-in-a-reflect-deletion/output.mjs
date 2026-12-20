import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.delete-property";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// A deletion of an unrelated property leaves Array.from available.
function clear(root) {
  Reflect.deleteProperty(root || {}, 'unused');
}
clear(globalThis);
let A;
try {
  ({
    Array: A
  } = globalThis);
} finally {/* empty */}
export const r = A.from([7]);