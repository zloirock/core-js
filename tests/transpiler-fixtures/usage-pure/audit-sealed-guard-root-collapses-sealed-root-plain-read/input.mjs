// A guard ROOT reading through a seal over a PLAIN nav collapses with it: the seal hides no short-circuit, so the value canon
// reads the nav as the proxy global it navigates and the claim needs no test at all.
export const sealedRootPlainRead = ((globalThis.window).self)?.window.Promise.resolve(1);
export const sealedRootBareClaim = ((globalThis.window).self)?.Promise.resolve(1);
export const sealedRootOptionalClaim = ((globalThis.window).self).window?.Promise.resolve(1);
let n = 0;
export const sealedRootSeqPrefix = ((n++, globalThis.window).self)?.window.Promise.resolve(1);
// the seal over a LIVE `?.` was always rendered - its short-circuit is the guard's own subject
export const sealedRootLiveOptional = ((globalThis.window?.self)).window.Promise.resolve(1);
// NEGATIVE: a kept write under the `?.` - the guard tests the write, no seal to preserve
let b;
export const keptWriteRoot = (b = globalThis.window)?.self.Array.of(5);
// NEGATIVE: no seal, so the whole navigation collapses and the claim needs no guard at all
export const unsealedRoot = (globalThis.window.self)?.window.Promise.resolve(1);
