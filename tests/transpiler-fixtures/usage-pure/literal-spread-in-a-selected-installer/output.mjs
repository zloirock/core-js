import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
// The spread supplies both arguments to the selected installer.
// Keep the replacement constructor and its own of method.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
function install(root, lib) {
  _Object$assign(...[root || {}, lib]);
}
install(_globalThis, {
  Array: {
    of: () => 'user'
  }
});
let A;
try {
  ({
    Array: A
  } = _globalThis);
} finally {/* empty */}
export const r = A.of(7);