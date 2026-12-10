import _Map from "@core-js/pure/actual/map/constructor";
import _self from "@core-js/pure/actual/self";
// Array destructuring sources navigating `globalThis.self.Array` collapse their proxy hops to
// `_self.Array` (lone element, multi-element, multi-hop, sequence-prefixed, and assignment),
// while a pure constructor leaf (`globalThis.self.Map`) whole-swaps to `_Map`.
const [arrEl] = _self.Array;
const [a, b] = _self.Array;
const [winEl] = _self.Array;
function eff() {}
const [seEl] = (eff(), _self.Array);
let assignEl;
[assignEl] = _self.Array;
const [mapEl] = _Map;
export { arrEl, a, b, winEl, seEl, assignEl, mapEl };