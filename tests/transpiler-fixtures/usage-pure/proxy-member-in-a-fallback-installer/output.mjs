import _globalThis from "@core-js/pure/actual/global-this";
// The global object may become a pure import before the next pass.
function copy(target, source) {
  for (const key in source) target[key] = source[key];
  return target;
}
const assign = _globalThis.Object.assign || copy;
function install(root, lib) {
  assign(root || {}, lib);
}
install(_globalThis, {
  Object: {
    groupBy: () => 'user'
  }
});
let O;
try {
  ({
    Object: O
  } = _globalThis);
} finally {/* empty */}
export const r = O.groupBy([7], value => value);