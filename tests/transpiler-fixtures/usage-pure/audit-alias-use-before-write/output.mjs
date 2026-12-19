import _Map from "@core-js/pure/actual/map/constructor";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
import _Promise from "@core-js/pure/actual/promise/constructor";
import _Promise$try from "@core-js/pure/actual/promise/try";
// A closure read textually before its alias write / hoisted declaration emits a runtime constructor
// identity guard (preserving the TypeError if called before the write), while reads after fold directly.
let M;
const early = () => typeof (M === _Map ? _Map$groupBy : M.groupBy);
M = _Map;
export const r = [early(), typeof _Map$groupBy];
const hoisted = () => typeof (P === _Promise ? _Promise$try : P.try);
var P = _Promise;
export const q = [hoisted(), typeof _Promise$try];