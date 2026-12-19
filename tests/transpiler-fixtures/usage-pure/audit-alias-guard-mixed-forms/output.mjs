import _Iterator from "@core-js/pure/actual/iterator/constructor";
import _Iterator$from from "@core-js/pure/actual/iterator/from";
import _Map from "@core-js/pure/actual/map";
import _Promise from "@core-js/pure/actual/promise/constructor";
import _Promise$try from "@core-js/pure/actual/promise/try";
// Conditional `var` and assignment destructures merge registrations and guard using the last
// written constructor; earlier branches fall back raw. Side-effecting computed keys stay raw,
// and swapped bindings take the wide namespace entry (`map`) so raw static reads find `groupBy`.
function fwd(c, d) {
  if (c) {
    var M = _Map;
  }
  if (d) M = _Promise;
  try {
    return typeof (M === _Promise ? _Promise$try : M.try);
  } catch (e) {
    return 'T';
  }
}
export const r1 = [fwd(false, true), fwd(false, false)];
function rev(c, d) {
  if (c) P = _Promise;
  if (d) {
    var P = _Iterator;
  }
  try {
    return typeof (P === _Iterator ? _Iterator$from : P.from);
  } catch (e) {
    return 'T';
  }
}
export const r2 = [rev(false, true), rev(true, false)];
let K;
let c1 = 0;
const cond = () => true;
if (cond()) K = _Map;
export const r3 = [typeof K[c1++, 'groupBy'], c1];