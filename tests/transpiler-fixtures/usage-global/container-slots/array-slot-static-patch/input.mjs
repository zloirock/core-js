// Usage-global still injects `es.array.from` when `patched[0].from` is monkey-patched
// (keeping the patched destructure native is locked by the pure twin).
const patched = [Array];
patched[0].from = function () { return []; };
const patchedSlotStaysNative = (function () {
  const { 0: { from } } = patched;
  return from;
})();
export { patchedSlotStaysNative };
