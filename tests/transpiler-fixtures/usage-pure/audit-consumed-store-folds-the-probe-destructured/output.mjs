import _Map from "@core-js/pure/actual/map";
import _self from "@core-js/pure/actual/self";
// Destructuring off a stored realm run preserves the terminal environment probe and throw check
// so the assigned variable records the actual environment value and rejects nullish hosts.
// Sequence effects in the stored base run once before the probe read.
let e = 0;
let held;
const Destructured = ((held = (e++, _self).window).Map, _Map);
export { e };
export { held };
export { Destructured };