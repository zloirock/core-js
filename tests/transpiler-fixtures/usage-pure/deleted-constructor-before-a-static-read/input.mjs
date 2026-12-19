// Removing the constructor must leave the later access throwing.
function clear(root) {
  Reflect.deleteProperty(root || {}, 'Array');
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
