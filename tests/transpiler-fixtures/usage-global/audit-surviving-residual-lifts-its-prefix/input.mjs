// Usage-global twin of surviving-residual prefix lift: each row reads a disjoint family/static
// (`Map`, `Set`, `Array.from`, `WeakMap`, `Array.of`) so no row masks another.
function eff() {}
let mm, oo;
({ Map: mm, other: oo } = (eff(), globalThis));
var { Set: vs, alsoOther } = (eff(), globalThis);
export const { from: nf, isArray } = (eff(), globalThis.Array);
export const { WeakMap: xw, stillOther } = (eff(), globalThis);
let k = 0;
const { [(k++, 'o') + 'f']: kf } = (eff(), Array);
export const r = [mm, oo, vs, alsoOther, nf, isArray, xw, stillOther, kf, k];
