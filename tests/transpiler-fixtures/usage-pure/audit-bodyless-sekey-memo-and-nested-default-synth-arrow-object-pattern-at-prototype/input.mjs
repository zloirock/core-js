// Negative: with no SE key and a quiet init the bodyless slot keeps its single statement, no memo.
const cond = true;
export const a5 = (() => { if (cond) var { at } = Array.prototype; return typeof at; })();
export const r = [a5];
