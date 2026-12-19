import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$resolve from "@core-js/pure/actual/promise/resolve";
import _self from "@core-js/pure/actual/self";
// A guard ROOT reading through a seal over a PLAIN nav collapses with it: the seal hides no short-circuit, so the value canon
// reads the nav as the proxy global it navigates and the claim needs no test at all.
export const sealedRootPlainRead = _Promise$resolve(1);
export const sealedRootBareClaim = _Promise$resolve(1);
export const sealedRootOptionalClaim = _Promise$resolve(1);
let n = 0;
export const sealedRootSeqPrefix = (n++, _Promise$resolve)(1);
// the seal over a LIVE `?.` was always rendered - its short-circuit is the guard's own subject
export const sealedRootLiveOptional = ((null == _globalThis.window ? void 0 : _self).window, _Promise$resolve)(1);
// NEGATIVE: a kept write under the `?.` - the guard tests the write, no seal to preserve
let b;
export const keptWriteRoot = null == (b = _globalThis.window) ? void 0 : _Array$of(5);
// NEGATIVE: no seal, so the whole navigation collapses and the claim needs no guard at all
export const unsealedRoot = _Promise$resolve(1);