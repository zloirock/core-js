// Fully-consumed destructures whose SE-wrapped init ends in an effect-free proxy member or
// constructor lift only the prefix (`eff();`, `eff2();`); a partial destructure with an
// unpolyfilled sibling (`isArray`) retains `_globalThis.Object` alongside `const keys = _Object$keys`.
const { from } = (eff(), globalThis.Array);
from([1]);
const { of } = (eff2(), Array);
of(2);
const { isArray, keys } = (eff3(), globalThis.Object);
isArray(keys);
