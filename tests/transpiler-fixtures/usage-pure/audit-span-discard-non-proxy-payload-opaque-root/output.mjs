import _Promise from "@core-js/pure/actual/promise";
// Negative: an opaque call root (`pick(Promise)`) proves nothing about its return value, so the
// navigation stays verbatim while only the surviving argument rewrites to `_Promise`.
function pick(x) {
  return cond ? x : other;
}
export const opaqueRoot = pick(_Promise).self.Array.of(7);