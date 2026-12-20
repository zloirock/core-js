// Conditional `var` and assignment destructures merge registrations and guard using the last
// written constructor; earlier branches fall back raw. Side-effecting computed keys stay raw,
// and swapped bindings take the wide namespace entry (`map`) so raw static reads find `groupBy`.
function fwd(c, d) {
  if (c) { var { Map: M } = globalThis; }
  if (d) ({ Promise: M } = globalThis);
  try { return typeof M.try; } catch (e) { return 'T'; }
}
export const r1 = [fwd(false, true), fwd(false, false)];
function rev(c, d) {
  if (c) ({ Promise: P } = globalThis);
  if (d) { var { Iterator: P } = globalThis; }
  try { return typeof P.from; } catch (e) { return 'T'; }
}
export const r2 = [rev(false, true), rev(true, false)];
let K;
let c1 = 0;
const cond = () => true;
if (cond()) ({ Map: K } = globalThis);
export const r3 = [typeof K[(c1++, 'groupBy')], c1];
