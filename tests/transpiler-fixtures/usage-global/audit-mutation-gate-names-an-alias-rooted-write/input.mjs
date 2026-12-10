// Alias-rooted static writes (`g.Array.from = patch`, `M.create = patch`) open the mutation gate
// for those constructors, widening `Array.from(xs).at(0)` and `Object.create(Array.prototype).includes(1)`.
const xs = [];
const g = globalThis;
g.Array.from = patch;
Array.from(xs).at(0);

const M = globalThis.self.Object;
M.create = patch;
Object.create(Array.prototype).includes(1);
