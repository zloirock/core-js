// Computed hop keys under collapsed leaves resolve their target globals (`Number`, `Map`),
// and the plain control uses a distinct global (`Set`) so neither masks the other.
let u;
let g = 0;
let e = 0;
let c = 0;
export const belowLeaf = (u = globalThis.window)?.[(g++, 'Number')].MAX_SAFE_INTEGER.toFixed(2);
export const seTailHopKey = (e++, globalThis)[(c++, 'self')].Map;
export const seTailPlain = (e++, globalThis).Set;
