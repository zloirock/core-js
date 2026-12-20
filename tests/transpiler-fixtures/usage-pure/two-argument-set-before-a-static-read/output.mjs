import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _globalThis from "@core-js/pure/actual/global-this";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
// With no third argument Reflect.set installs undefined.
// A static polyfill would hide the failure of the later read.
function clear(root) {
  _Reflect$set(root || {}, 'Array');
}
clear(_globalThis);
let A;
try {
  ({
    Array: A
  } = _globalThis);
} finally {/* empty */}
export const r = (() => {
  try {
    return A.from([7]);
  } catch (error) {
    return _nameMaybeFunction(error);
  }
})();