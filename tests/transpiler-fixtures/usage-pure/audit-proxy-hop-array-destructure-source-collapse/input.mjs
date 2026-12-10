// Array destructuring sources navigating `globalThis.self.Array` collapse their proxy hops to
// `_self.Array` (lone element, multi-element, multi-hop, sequence-prefixed, and assignment),
// while a pure constructor leaf (`globalThis.self.Map`) whole-swaps to `_Map`.
const [ arrEl ] = globalThis.self.Array;
const [ a, b ] = globalThis.self.Array;
const [ winEl ] = globalThis.self.window.Array;
function eff() {}
const [ seEl ] = (eff(), globalThis.self.Array);
let assignEl;
[ assignEl ] = globalThis.self.Array;
const [ mapEl ] = globalThis.self.Map;
export { arrEl, a, b, winEl, seEl, assignEl, mapEl };
