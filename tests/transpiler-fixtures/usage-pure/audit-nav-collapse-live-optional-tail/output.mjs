import _Number$MAX_SAFE_INTEGER from "@core-js/pure/actual/number/max-safe-integer";
import _Number$parseFloat from "@core-js/pure/actual/number/parse-float";
import _self from "@core-js/pure/actual/self";
// Quiet realm hops (plain, string-literal key, and optional) collapse to `_self` or `_self.top`;
// an effectful computed key (`[(k++, 'window')]`) retains its source bracket read and store.
let plainTail, computedTail, nameableKeyTail, liveOptionalTail, vestigialOptionalTail, mixedTail;
let k = 0;
export const plain = (plainTail = _self, _Number$MAX_SAFE_INTEGER);
export const computed = (computedTail = _self[k++, 'window']).Number.MIN_SAFE_INTEGER;
export const nameableKey = (nameableKeyTail = _self, _Number$parseFloat)('1.5');
export const liveOptional = (liveOptionalTail = _self.top).Number.EPSILON;
export const vestigialOptional = (vestigialOptionalTail = _self).Number.MAX_VALUE;
export const mixed = (mixedTail = _self.top).Number.MIN_VALUE;