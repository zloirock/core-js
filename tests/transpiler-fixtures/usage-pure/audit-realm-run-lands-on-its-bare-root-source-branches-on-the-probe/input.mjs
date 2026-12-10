// Negative: an explicit `?.` over `.window` branches on the probe, so `_self.window?.Number` stays guarded.
let f;
export const sourceBranchesOnTheProbe = (f = self.window?.Number)?.isInteger(1);
export { f };
