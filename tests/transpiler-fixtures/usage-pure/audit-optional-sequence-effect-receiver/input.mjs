// Optional dispatch over a sequence receiver with side effects: the stable receiver is reused,
// its prefix runs once in the nullish guard test, and only a computed key's effect stays in the alternate.
const arr = [3, [1, 2]];
export const a1 = (eff(), arr)?.flat();
export const a2 = (eff(), arr)?.at(1);
export const a3 = (eff(), arr)?.[(eff2(), 'flat')]();
export const a4 = (eff(), arr)?.flat()?.at(0);
// Negatives: a bare reusable receiver keeps a plain nullish test, and a pure prefix adds no effect.
export const a5 = arr?.[(eff2(), 'flat')]();
export const a6 = (0, arr)?.flat();
export const r = [a1, a2, a3, a4, a5, a6];
