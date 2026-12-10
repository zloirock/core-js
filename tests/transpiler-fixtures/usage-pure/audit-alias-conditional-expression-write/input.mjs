// A write under a conditional expression container (ternary branch, logical operand, or arrow body)
// refuses unconditional static folding and emits runtime constructor identity guards, while
// test-position and sequence writes keep unconditional static folding.
function viaTernary(c) {
  let M;
  c ? ({ Map: M } = globalThis) : 0;
  return typeof M.groupBy;
}
function viaLogical(c) {
  let P;
  c && ({ Promise: P } = globalThis);
  return typeof P.try;
}
let O;
const w = () => ({ Object: O } = globalThis);
export const lazy = [w, observe(() => typeof O.fromEntries)];
let T;
(({ Map: T } = globalThis) ? 1 : 2);
export const test = typeof T.groupBy;
let Q;
(0, { Promise: Q } = globalThis);
export const seq = typeof Q.try;
function observe(read) {
  try { return read(); } catch (error) { if (error instanceof TypeError) return 'TypeError'; throw error; }
}
export const r = [viaTernary(true), observe(() => viaTernary(false)), viaLogical(true), observe(() => viaLogical(false))];
