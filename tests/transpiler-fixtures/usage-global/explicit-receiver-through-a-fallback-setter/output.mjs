import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.set";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// Reflect.set writes on the fourth argument when one is supplied.
function write(target, key, value, receiver) {
  receiver[key] = value;
  return true;
}
const set = Reflect.set || write;
function install(root, lib) {
  set({}, 'Array', lib, root || {});
}
install(globalThis, {
  from: () => 'user'
});
let O;
try {
  ({
    Array: O
  } = globalThis);
} finally {/* empty */}
export const r = O.from([7]);