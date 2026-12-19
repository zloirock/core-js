import _globalThis from "@core-js/pure/actual/global-this";
import _Iterator$from from "@core-js/pure/actual/iterator/from";
// A defined deeply nested realm element makes its receiver default dead.
// The pattern remains native while the later Iterator.from call folds through its constructor claim.
let deepFb = {};
const [[{
  Iterator: I
} = deepFb]] = [[_globalThis]];
export const viaDeepDeadDefault = _Iterator$from([0, 3]);