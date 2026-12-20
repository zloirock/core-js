import _globalThis from "@core-js/pure/actual/global-this";
// The call with injection disabled requires an existing globalThis.
// Its write must still prevent substitution of Object.values below.
export function install(root, lib) {
  root.Object = lib;
}
// core-js-disable-next-line
install(globalThis, {
  values: () => [99]
});
let O;
try {
  ({
    Object: O
  } = _globalThis);
} finally {/* empty */}
export const r = O.values({
  a: 7
});