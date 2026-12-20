import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
// With the flag off the wrapper writes to a fresh object. Keep the
// polyfill for the direct Array.from call on this path.
function install(root, enabled) {
  _Object$assign(enabled ? root : {}, {
    Array: {
      from: () => [99]
    }
  });
}
install(_globalThis, false);
export const r = _Array$from([7]);