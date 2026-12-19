// A fallback for the namespace still allows the native deletion to run.
const fallback = { deleteProperty(target, key) { return delete target[key]; } };
function clear(root) {
  (globalThis.Reflect || fallback).deleteProperty(root || {}, 'Array');
}
clear(globalThis);
let A;
try {
  ({ Array: A } = globalThis);
} finally { /* empty */ }
export const r = (() => {
  try {
    return A.from([7]);
  } catch (error) {
    return error.name;
  }
})();
