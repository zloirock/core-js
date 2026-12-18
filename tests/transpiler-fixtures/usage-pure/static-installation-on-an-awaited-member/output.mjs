import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
// The selected member of the awaited root receives the replacement method.
async function install(root) {
  _Object$assign((await root).Array, {
    from: () => 'user'
  });
}
await install(_globalThis);
let A;
try {
  ({
    Array: A
  } = _globalThis);
} finally {/* empty */}
export const r = A.from([7]);