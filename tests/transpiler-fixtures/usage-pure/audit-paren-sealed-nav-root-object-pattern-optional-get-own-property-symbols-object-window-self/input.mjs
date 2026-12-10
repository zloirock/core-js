// Probe-carrying static extraction inside a `for`-init declarator keeps the sealed probe ahead of
// `_Object$getOwnPropertySymbols`.
let c6 = 0;
for (const { getOwnPropertySymbols: fh1 } = (globalThis.window?.self.window).Object; c6 < 1; c6++) void fh1;
export { c6 };
