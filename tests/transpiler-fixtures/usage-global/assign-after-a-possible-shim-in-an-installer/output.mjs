import "core-js/modules/es.object.group-by";
// A local shim can make the installer call look like an ordinary method.
// The assignment still replaces Object before the destructuring read.
if (!Object.assign) Object.assign = globalThis.legacyAssign;
function install(root, lib) {
  Object.assign(root || {}, lib);
}
install(globalThis, {
  Object: {
    groupBy: () => 'user'
  }
});
let O;
try {
  ({
    Object: O
  } = globalThis);
} finally {/* empty */}
export const r = O.groupBy([7], value => value);