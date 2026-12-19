// With no third argument Reflect.set installs undefined.
// A static polyfill would hide the failure of the later read.
function clear(root) {
  Reflect.set(root || {}, 'Array');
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
