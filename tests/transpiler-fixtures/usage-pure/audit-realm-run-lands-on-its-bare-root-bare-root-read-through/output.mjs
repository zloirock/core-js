import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
import _self from "@core-js/pure/actual/self";
// Bare backed root (`self.window.Number`) folds onto `_self.Number` and erases the dead `?.`.
let a;
export const bareRootReadThrough = (a = _self.Number, _Number$isInteger)(1);
export { a };