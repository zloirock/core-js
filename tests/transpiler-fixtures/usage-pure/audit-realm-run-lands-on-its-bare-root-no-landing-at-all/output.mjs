import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
// An unbacked root (`window.window.Number`) keeps its original receiver read while the
// receiver-independent static still receives `_Number$isInteger`.
let g;
export const noLandingAtAll = (g = window.window.Number, _Number$isInteger)(1);
export { g };