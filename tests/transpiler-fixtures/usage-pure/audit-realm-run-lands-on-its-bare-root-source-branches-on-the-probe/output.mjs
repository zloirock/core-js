import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
import _self from "@core-js/pure/actual/self";
// Negative: an explicit `?.` over `.window` branches on the probe, so `_self.window?.Number` stays guarded.
let f;
export const sourceBranchesOnTheProbe = null == (f = _self.window?.Number) ? void 0 : _Number$isInteger(1);
export { f };