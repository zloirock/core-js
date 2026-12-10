// Usage-global twin of chain-assignment-rooted hop collapse: each line uses a distinct target
// global/static, including nested assignment `(e = f = globalThis).self.Number.isFinite(1)`.
let a, b, c, d, e, f;
const g = globalThis;
export const viaAssign = (a = globalThis).self.Array.from([1]);
export const pureLeaf = (b = globalThis).self.Map;
export const noHop = (c = globalThis).Promise;
export const aliasInAssign = (d = g).self.Reflect.ownKeys({});
export const nestedAssign = (e = f = globalThis).self.Number.isFinite(1);
