import _globalThis from "@core-js/pure/actual/global-this";
import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
// A quiet computed realm hop (`globalThis.window['window'].Number`) rides the landing onto
// `_globalThis.Number` just like its dotted twin.
let i;
export const computedHopRidesTheFold = (i = _globalThis.Number, _Number$isInteger)(1);
export { i };