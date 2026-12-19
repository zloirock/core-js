import _globalThis from "@core-js/pure/actual/global-this";
// A local shim can obscure the write through the first argument.
if (!Object.defineProperty) Object.defineProperty = _globalThis.alternate;
function install(root, lib) {
  Object.defineProperty(root || {}, 'Array', {
    value: lib
  });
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