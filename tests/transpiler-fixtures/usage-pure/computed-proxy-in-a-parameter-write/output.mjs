import _globalThis from "@core-js/pure/actual/global-this";
// In a browser window the computed key selects the global object again.
// The installed Object supplies its own values method.
function patch(root, key) {
  root[key].Object = {
    values: () => [99]
  };
}
patch(_globalThis, 'window');
let O;
try {
  ({
    Object: O
  } = _globalThis);
} finally {/* empty */}
export const r = O.values({
  a: 7
});