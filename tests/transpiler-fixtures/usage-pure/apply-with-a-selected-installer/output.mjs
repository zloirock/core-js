import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
import _Reflect$apply from "@core-js/pure/actual/reflect/apply";
// Reflect.apply passes the first element of the list to the selected installer.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
function install(root, lib) {
  _Reflect$apply(_Object$assign, Object, [root || {}, lib]);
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