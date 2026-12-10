import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
import _self from "@core-js/pure/actual/self";
// Bare backed root (`self.window.Number`) collapses the plain realm run onto `_self.Number`.
let b;
export const bareRootPlainTwin = (b = _self.Number, _Number$isInteger)(1);
export { b };