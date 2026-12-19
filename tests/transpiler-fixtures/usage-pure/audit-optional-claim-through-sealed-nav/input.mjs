// Parenthesized plain realm navigations (`(globalThis.window).self`, `(globalThis.self).window`)
// carry no live first-hop optional, so realm collapse erases all downstream guards across calls,
// sequences, and multiple optionals, leaving `_Array$of(5)`, `_Promise$resolve(1)`, and `_self.Array?.prototype`.
let n = 0;
export const optionalCallThroughSeal = (globalThis.window).self.Array?.of(5);
export const optionalCallDeeperSeal = ((globalThis.window).self).Array?.of(5);
export const optionalMemberThroughSeal = (globalThis.window).self.Array?.prototype;
export const optionalCallSeqSeal = ((n++, globalThis.window)).self.Array?.of(5);
export const sealedNavUnderOptionalClaim = (globalThis.window.self)?.Promise?.resolve(1);
export const erasableHopUnderSeal = (globalThis.self).window?.Array.of(5);
export const noSeal = globalThis.window.self.Array?.of(5);
export const twoOptionalsOneSeal = ((globalThis.window)).self?.Promise?.resolve(1);
export const twoOptionalsOneSealCtor = ((globalThis.window)).self?.Array?.of(5);
export const twoOptionalsSeqSeal = ((n++, globalThis.window)).self?.Promise?.resolve(1);
export const noOptional = (globalThis.window).self.Array.of(5);
