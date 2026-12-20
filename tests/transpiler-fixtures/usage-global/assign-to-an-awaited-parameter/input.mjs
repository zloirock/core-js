// The installer can receive the global object through a promise.
async function install(root, lib) {
  Object.assign(await root, lib);
}
await install(globalThis, { Array: { from: () => 'user' } });
let A;
try {
  ({ Array: A } = globalThis);
} finally { /* empty */ }
export const r = A.from([7]);
