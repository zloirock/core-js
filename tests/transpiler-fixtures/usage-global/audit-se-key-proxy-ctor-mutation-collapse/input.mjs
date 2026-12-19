// Usage-global keeps the effectful proxy-hop constructor mutation verbatim while injecting
// `globalThis`, `self`, and the `Set` constructor family (pure twin keeps `new Set` native).
let e = 0;
globalThis[(e++, 'self')].Set = function () {};
const s = new Set([1]);
export { s };
