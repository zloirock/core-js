import _globalThis from "@core-js/pure/actual/global-this";
import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
// A quiet computed realm hop below the fold (`globalThis['window'].window.Number`) rides the landing
// onto `_globalThis.Number` just like its dotted twin.
let j;
export const computedHopBelowTheFoldRidesToo = (j = _globalThis.Number, _Number$isInteger)(1);
export { j };