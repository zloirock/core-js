// After awaiting Object.assign, the installer passes the global object
// as the target. Preserve the replacement of Array and its from method.
async function install(root, lib) {
  (await Object.assign)(root, lib);
}
await install(globalThis, { Array: { from: () => 'user' } });
let A;
try {
  ({ Array: A } = globalThis);
} finally { /* empty */ }
export const r = A.from([7]);
