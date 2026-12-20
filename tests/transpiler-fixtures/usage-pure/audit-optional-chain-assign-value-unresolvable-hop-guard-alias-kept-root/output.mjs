import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _globalThis from "@core-js/pure/actual/global-this";
// A guarded instance call owns the rendering of its alias-rooted proxy store `(t = g.window)?.self`:
// emits `null == (t = g.window) ? void 0 : _findLastMaybeArray(t.Array.prototype)...` without overlap.
const g = _globalThis;
let t;
export const aliasKeptRoot = null == (t = g.window) ? void 0 : _findLastMaybeArray(t.Array.prototype).call([1, 2], x => x < 2);