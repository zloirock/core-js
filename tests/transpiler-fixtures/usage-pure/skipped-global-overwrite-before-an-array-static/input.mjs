// With the flag off the wrapper writes to a fresh object. Keep the
// polyfill for the direct Array.from call on this path.
function install(root, enabled) {
  Object.assign(enabled ? root : {}, { Array: { from: () => [99] } });
}
install(globalThis, false);
export const r = Array.from([7]);
