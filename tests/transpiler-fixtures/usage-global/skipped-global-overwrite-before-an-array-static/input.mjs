// The wrapper writes into a fresh object. Array.from still needs
// its polyfill on the original constructor.
function install(root, enabled) {
  Object.assign(enabled ? root : {}, { Array: { from: () => [99] } });
}
install(globalThis, false);
export const r = Array.from([7]);
