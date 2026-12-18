import _globalThis from "@core-js/pure/actual/global-this";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
// Reflect.set writes on the fourth argument when one is supplied.
function write(target, key, value, receiver) {
  receiver[key] = value;
  return true;
}
const set = _Reflect$set;
function install(root, lib) {
  set({}, 'Array', lib, root || {});
}
install(_globalThis, {
  from: () => 'user'
});
let O;
try {
  ({
    Array: O
  } = _globalThis);
} finally {/* empty */}
export const r = O.from([7]);