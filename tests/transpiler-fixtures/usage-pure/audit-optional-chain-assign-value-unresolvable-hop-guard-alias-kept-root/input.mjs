// A guarded instance call owns the rendering of its alias-rooted proxy store `(t = g.window)?.self`:
// emits `null == (t = g.window) ? void 0 : _findLastMaybeArray(t.Array.prototype)...` without overlap.
const g = globalThis;
let t;
export const aliasKeptRoot = (t = g.window)?.self.Array.prototype.findLast.call([1, 2], x => x < 2);
