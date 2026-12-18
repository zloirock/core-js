// The selected member of the awaited root receives the replacement method.
async function install(root) {
  Object.assign((await root).Array, { from: () => 'user' });
}
await install(globalThis);
let A;
try {
  ({ Array: A } = globalThis);
} finally { /* empty */ }
export const r = A.from([7]);
