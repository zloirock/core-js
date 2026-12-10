// Negative: an opaque call root (`pick(Promise)`) proves nothing about its return value, so the
// navigation stays verbatim while only the surviving argument rewrites to `_Promise`.
function pick(x) { return cond ? x : other; }
export const opaqueRoot = pick(Promise).self.Array.of(7);
