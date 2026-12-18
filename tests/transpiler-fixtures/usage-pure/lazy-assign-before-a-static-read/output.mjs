import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
// A cached installer can replace the constructor before the pattern reads it.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
let assign;
function install(root, lib) {
  (assign ||= _Object$assign)(root || {}, lib);
}
install(_globalThis, {
  Array: {
    from: () => 'user'
  }
});
let A;
try {
  ({
    Array: A
  } = _globalThis);
} finally {/* empty */}
export const r = A.from([7]);