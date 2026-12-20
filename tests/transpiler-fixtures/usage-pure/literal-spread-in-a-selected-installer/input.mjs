// The spread supplies both arguments to the selected installer.
// Keep the replacement constructor and its own of method.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
function install(root, lib) {
  (Object.assign || copy)(...[root || {}, lib]);
}
install(globalThis, { Array: { of: () => 'user' } });
let A;
try {
  ({ Array: A } = globalThis);
} finally { /* empty */ }
export const r = A.of(7);
