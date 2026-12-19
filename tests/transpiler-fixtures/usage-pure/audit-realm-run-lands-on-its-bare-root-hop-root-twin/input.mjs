// Hop-rooted twin (`globalThis.self.window.Number`) lands on `_self.Number` and erases the dead `?.`.
let c;
export const hopRootTwin = (c = globalThis.self.window.Number)?.isInteger(1);
export { c };
