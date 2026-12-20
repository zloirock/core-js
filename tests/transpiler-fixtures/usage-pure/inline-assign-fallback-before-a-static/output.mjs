import _globalThis from "@core-js/pure/actual/global-this";
import _Object$assign from "@core-js/pure/actual/object/assign";
// The selected method can overwrite the global even without a local alias.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
_Object$assign(_globalThis, {
  Array: {
    from: () => 'user'
  }
});
let O;
try {
  ({
    Array: O
  } = _globalThis);
} finally {/* empty */}
export const r = O.from([7]);