import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// a seal over a LIVE `?.` with a PLAIN read above it performs that read itself and throws off-window,
// so an OPTIONAL claim over it tests the READ, not the probe under the seal; an optional consumer
// performs no read and keeps keying onto the probe under the seal.
export const sealedPlainReadOptionalClaim = ((null == _globalThis.window ? void 0 : _self).Symbol, _Symbol$iterator);
export const sealedPlainReadCallRoot = ((null == (() => _globalThis)().window ? void 0 : _self).Symbol, _Symbol$iterator);
let w;
export const sealedPlainReadWriteRoot = ((null == (w = _globalThis).window ? void 0 : _self).Symbol, _Symbol$iterator);
export { w };
export const sealedOptionalConsumer = null == _globalThis.window ? void 0 : _Array$of;