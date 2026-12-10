import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
import _self from "@core-js/pure/actual/self";
// Hop-rooted twin (`globalThis.self.window.Number`) lands on `_self.Number` and erases the dead `?.`.
let c;
export const hopRootTwin = (c = _self.Number, _Number$isInteger)(1);
export { c };