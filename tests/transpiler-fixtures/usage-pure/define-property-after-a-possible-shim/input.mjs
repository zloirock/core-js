// A local shim can obscure the write through the first argument.
if (!Object.defineProperty) Object.defineProperty = globalThis.alternate;
function install(root, lib) {
  Object.defineProperty(root || {}, 'Array', { value: lib });
}
install(globalThis, { from: () => 'user' });
let C;
try {
  ({ Array: C } = globalThis);
} finally { /* empty */ }
export const r = C.from([7]);
