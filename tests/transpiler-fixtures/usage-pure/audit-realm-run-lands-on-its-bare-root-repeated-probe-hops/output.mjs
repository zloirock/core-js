import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
import _self from "@core-js/pure/actual/self";
// Repeated probe hops (`self.window.window.Number`) collapse onto `_self.Number`.
let e;
export const repeatedProbeHops = (e = _self.Number, _Number$isInteger)(1);
export { e };