import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _globalThis from "@core-js/pure/actual/global-this";
import _Reflect$deleteProperty from "@core-js/pure/actual/reflect/delete-property";
// A fallback for the namespace still allows the native deletion to run.
const fallback = {
  deleteProperty(target, key) {
    return delete target[key];
  }
};
function clear(root) {
  _Reflect$deleteProperty(root || {}, 'Array');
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