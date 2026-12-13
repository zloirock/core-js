// a seal over a LIVE `?.` with a PLAIN read above it performs that read itself and throws off-window,
// so an OPTIONAL claim over it tests the READ, not the probe under the seal; an optional consumer
// performs no read and keeps keying onto the probe under the seal.
export const sealedPlainReadOptionalClaim = (globalThis.window?.self).Symbol?.iterator;
export const sealedPlainReadCallRoot = ((() => globalThis)().window?.self).Symbol?.iterator;
let w;
export const sealedPlainReadWriteRoot = ((w = globalThis).window?.self).Symbol?.iterator;
export { w };
export const sealedOptionalConsumer = (globalThis.window?.self)?.Array?.of;
