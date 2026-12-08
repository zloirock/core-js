// Negative: stepping onto an unproven slot after a sequence prefix keeps `.Map` attached to the
// assignment expression while preserving the prefix's rewrite.
let q;
const arr = [1];
export const nonGlobalUnderHop = (q = (arr.at(0), globalThis).noSuchSlot).Map.name;
