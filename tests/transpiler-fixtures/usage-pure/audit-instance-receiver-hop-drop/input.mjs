// Once a guard memoizes the root, the tail hangs off a ref carrying that root's provenance
// and redundant proxy hops above it drop (matching chain-combine). Hops only: a plan
// resolving a pure root would inject an unrelated import.
export const plainInstanceArm = globalThis.window?.self.box.flat(1);
export const deepNavInstanceArm = globalThis.window?.self.window.box.flat(2);

// the chain-COMBINE arm always rebuilt its tail from clones and dropped the hops - it is the
// shape the arm above now agrees with
export const chainCombineArm = globalThis.window?.self.box.flat().at(0);

// a live `?.` over a DEEP hop is not a probe either - only the FIRST hop off the root reads the
// host environment, and unsealed deep hops belong to the same collapse
export const deepHopNoProbe = globalThis.self.window?.self.Array;
export const deepHopDispatch = globalThis.self.window?.self.box.flat(3);

// POSITIVE control: the FIRST hop off the root IS the probe, and its guard stays
export const firstHopProbe = globalThis.window?.self.Array;

// POSITIVE control: a SEAL over the first-hop probe chain keeps the guard inside the parens
export const sealedDeepHop = (globalThis.window?.self).Array;

// NEGATIVE: with no live `?.` the whole navigation collapses to the root, hops and all
export const noOptionalHop = globalThis.self.window.box.flat(1);
