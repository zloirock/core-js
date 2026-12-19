import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
// After awaiting Object.assign, the installer passes the global object
// as the target. Preserve the replacement of Array and its from method.
async function install(root, lib) {
  (await _Object$assign)(root, lib);
}
await install(_globalThis, {
  Array: {
    from: () => 'user'
  }
});
let A;
try {
  ({
    Array: A
  } = _globalThis);
} finally {/* empty */}
export const r = A.from([7]);