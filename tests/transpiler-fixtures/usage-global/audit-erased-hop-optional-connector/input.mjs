// Usage-global keeps sealed and unsealed optional-chain proxy-hop forms verbatim while injecting
// `globalThis`, `self`, and distinct static/instance polyfills reached past the erased hop.
let called;
export const callPastSeal = ((called = globalThis.window)?.self)(1);

let dotted;
export const dottedContinuation = (dotted = globalThis.window)?.self.Array.of(1).at(0);
let computed;
export const computedContinuation = (computed = globalThis.window)?.self["Array"].fromAsync([2]);
