import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
// The installer can receive the global object through a promise.
async function install(root, lib) {
  _Object$assign(await root, lib);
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