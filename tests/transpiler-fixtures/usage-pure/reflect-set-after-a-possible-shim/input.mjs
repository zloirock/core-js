// A local shim can obscure the write through the first argument.
if (typeof legacySet === 'function') Object.assign(Reflect, { set: legacySet });
function install(root, lib) {
  Reflect.set(root || {}, 'Array', lib);
}
install(globalThis, { from: () => 'user' });
let C;
try {
  ({ Array: C } = globalThis);
} finally { /* empty */ }
export const r = C.from([7]);
