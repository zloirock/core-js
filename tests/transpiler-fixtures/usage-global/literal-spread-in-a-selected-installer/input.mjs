// The spread supplies both arguments and already requests Array.from.
// Reading Array.of must add a separate module.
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
