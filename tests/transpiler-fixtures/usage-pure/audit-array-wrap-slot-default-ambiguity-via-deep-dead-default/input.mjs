// A defined deeply nested realm element makes its receiver default dead.
// The pattern remains native while the later Iterator.from call folds through its constructor claim.
let deepFb = {};
const [[{ Iterator: I } = deepFb]] = [[globalThis]];
export const viaDeepDeadDefault = I.from([0, 3]);
