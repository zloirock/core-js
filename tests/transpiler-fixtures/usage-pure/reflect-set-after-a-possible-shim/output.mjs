import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
import _Reflect from "@core-js/pure/actual/reflect";
// A local shim can obscure the write through the first argument.
if (typeof legacySet === 'function') _Object$assign(_Reflect, {
  set: legacySet
});
function install(root, lib) {
  _Reflect.set(root || {}, 'Array', lib);
}
install(_globalThis, {
  from: () => 'user'
});
let C;
try {
  ({
    Array: C
  } = _globalThis);
} finally {/* empty */}
export const r = C.from([7]);