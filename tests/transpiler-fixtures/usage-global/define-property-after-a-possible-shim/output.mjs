import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// A local shim can obscure the write through the first argument.
if (!Object.defineProperty) Object.defineProperty = globalThis.alternate;
function install(root, lib) {
  Object.defineProperty(root || {}, 'Array', {
    value: lib
  });
}
install(globalThis, {
  from: () => 'user'
});
let C;
try {
  ({
    Array: C
  } = globalThis);
} finally {/* empty */}
export const r = C.from([7]);