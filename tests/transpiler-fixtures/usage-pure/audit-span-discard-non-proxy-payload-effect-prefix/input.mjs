// A harvested side-effecting prefix keeps its own nested polyfill rewrites: `eff(Map)` rewrites
// to `eff(_Map)` ahead of `_Array$of`.
function eff(v) { return v; }
export const effectPrefix = (eff(Map), globalThis).self.Array.of(4);
