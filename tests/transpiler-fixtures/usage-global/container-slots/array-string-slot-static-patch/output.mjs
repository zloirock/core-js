import "core-js/modules/es.object.values";
// Usage-global still injects `es.object.values` when `patchedString['0'].values` is patched
// (keeping the patched destructure native is locked by the pure twin).
const patchedString = [Object];
patchedString['0'].values = function () {
  return [];
};
const patchedStringSpellingStaysNative = function () {
  const {
    0: {
      values
    }
  } = patchedString;
  return values;
}();
export { patchedStringSpellingStaysNative };