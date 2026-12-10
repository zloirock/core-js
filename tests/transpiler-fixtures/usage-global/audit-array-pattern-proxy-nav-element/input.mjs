// Usage-global detects statics across array-pattern proxy-nav shapes (cascade assignment, nested
// pattern, pattern default); row 3 uses `Array.fromAsync` so `es.array.from` does not mask it.
// Negative controls: single-hop `globalThis.Array` (`isArray`) and object-pattern host (`getOwnPropertyNames`).
let n = 0;
let w;
let getPrototypeOf;
export const [{ of }] = [globalThis.self.Array];
export const [{ trunc }] = [globalThis.self.window.Math];
export const [{ fromAsync }] = [(globalThis.window).self.Array];
export const [{ keys }] = [globalThis.window?.self.Object];
export const [{ entries }] = [(n++, globalThis.self).Object];
export const [{ values }] = [(w = globalThis.self).Object];
[{ getPrototypeOf }] = [globalThis.self.Object];
export const [[{ freeze }]] = [[globalThis.self.Object]];
export const [{ seal } = globalThis.self.Object] = [];
export const [{ isArray }] = [globalThis.Array];
export const { getOwnPropertyNames } = globalThis.self.Object;
