// A deletion of an unrelated property leaves Array.from available.
function clear(root) {
  Reflect.deleteProperty(root || {}, 'unused');
}
clear(globalThis);
let A;
try {
  ({ Array: A } = globalThis);
} finally { /* empty */ }
export const r = A.from([7]);
