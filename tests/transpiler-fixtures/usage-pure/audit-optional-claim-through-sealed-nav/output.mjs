import _Array$of from "@core-js/pure/actual/array/of";
import _Promise$resolve from "@core-js/pure/actual/promise/resolve";
import _self from "@core-js/pure/actual/self";
// Parenthesized plain realm navigations (`(globalThis.window).self`, `(globalThis.self).window`)
// carry no live first-hop optional, so realm collapse erases all downstream guards across calls,
// sequences, and multiple optionals, leaving `_Array$of(5)`, `_Promise$resolve(1)`, and `_self.Array?.prototype`.
let n = 0;
export const optionalCallThroughSeal = _Array$of(5);
export const optionalCallDeeperSeal = _Array$of(5);
export const optionalMemberThroughSeal = _self.Array?.prototype;
export const optionalCallSeqSeal = (n++, _Array$of)(5);
export const sealedNavUnderOptionalClaim = _Promise$resolve(1);
export const erasableHopUnderSeal = _Array$of(5);
export const noSeal = _Array$of(5);
export const twoOptionalsOneSeal = _Promise$resolve(1);
export const twoOptionalsOneSealCtor = _Array$of(5);
export const twoOptionalsSeqSeal = (n++, _Promise$resolve)(1);
export const noOptional = _Array$of(5);