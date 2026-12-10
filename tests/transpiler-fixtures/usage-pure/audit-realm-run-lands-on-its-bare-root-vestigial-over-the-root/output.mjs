import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
import _self from "@core-js/pure/actual/self";
// A vestigial `?.` standing directly on the backed root `self` erases as the run lands on `_self.Number`.
let d;
export const vestigialOverTheRoot = (d = _self.Number, _Number$isInteger)(1);
export { d };