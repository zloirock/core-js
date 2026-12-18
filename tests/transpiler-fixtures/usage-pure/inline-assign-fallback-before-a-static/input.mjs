// The selected method can overwrite the global even without a local alias.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
(Object.assign || copy)(globalThis, { Array: { from: () => 'user' } });
let O;
try {
  ({ Array: O } = globalThis);
} finally { /* empty */ }
export const r = O.from([7]);
