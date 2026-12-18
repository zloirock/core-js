// After awaiting Object.assign, the installer passes the global object
// as the target. The assignment and the later read need separate modules.
async function install(root, lib) {
  (await Object.assign)(root, lib);
}
await install(globalThis, { Array: { from: () => 'user' } });
let A;
try {
  ({ Array: A } = globalThis);
} finally { /* empty */ }
export const r = A.from([7]);
