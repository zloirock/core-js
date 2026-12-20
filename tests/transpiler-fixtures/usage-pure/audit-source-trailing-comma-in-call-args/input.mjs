// Trailing commas in call / constructor argument lists across instance dispatch, guarded navs,
// and callee swaps: Babel's golden reprint omits ES2017 trailing commas (unplugin's structural
// AST comparator checks AST parity; token-level trailing-comma stripping is guarded by unit tests).
const a = [[1]];

export const instanceDispatch = a.flat(1,);
export const twoArgs = a.at(0,);
export const commaThenComment = a.flat(1, /* c */);
export const underNavGuard = globalThis.window?.Array.from([1],);
export const combinedSlots = a.flat?.(1,).at(0,);

// the callee-swap half: the list itself stays, only its comma goes
export const plainClaim = Array.from([1],);
export const constructed = new Map([[1, 2]],);

// a comma the argument itself contains is not the list's own
export const inString = ["x"].includes("a,",);
export const inRegex = ["x"].includes(/a,/.source,);

// NEGATIVE: the same lists without a source comma print the same
export const plain = a.flat(1);
export const zeroArity = a.flat(/* c */);
