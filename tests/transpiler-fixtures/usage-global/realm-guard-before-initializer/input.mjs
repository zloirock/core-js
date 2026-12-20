// Usage-global parity for a closure declared before the realm initializer: loads globalThis,
// the Promise constructor bundle, and the named static `resolve` (pure distinguishes the whole constructor).
function f() { return g.Promise.resolve(1); }
var g = globalThis;
export const result = typeof f().then;
