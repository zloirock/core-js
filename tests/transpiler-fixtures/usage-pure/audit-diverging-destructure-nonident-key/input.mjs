// Quoted siblings retain native reads in the mirrored realm branch; supplied objects stay native.
// Resolved computed strings use the same literal keys. A numeric key needs a separate read.
const { Array: { from }, "with-dash": w } = c ? globalThis : userObj;
export const r = from([1]);
export const r2 = w;

// A computed key resolving to a quoted name mirrors the same branch.
const dash = "a-b";
const { Map: { groupBy }, [dash]: v } = c2 ? globalThis : otherObj;
export const r3 = groupBy;
export const r4 = v;

// Keep the numeric sibling native and guard of by the selected Array identity.
const { Array: { of }, 0: zero } = c3 ? globalThis : thirdObj;
export const r5 = of;
export const r6 = zero;
