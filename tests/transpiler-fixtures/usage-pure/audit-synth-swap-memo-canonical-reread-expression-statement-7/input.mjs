// An effectful inline chain-root call survives ahead of the synth literal (`seCallRoot`), while
// a provably-pure inline root call (`pureCallRoot`) drops cleanly.
let n = 0;
function seCallRoot({ groupBy: g3, gone } = (() => (n++, globalThis))().Map) { return [g3, gone]; }
function pureCallRoot({ groupBy: g4, gone } = (() => globalThis)().Map) { return [g4, gone]; }
seCallRoot();
pureCallRoot();
