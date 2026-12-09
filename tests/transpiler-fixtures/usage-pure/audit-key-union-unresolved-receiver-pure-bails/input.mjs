// the reachable-key union is a usage-global mechanism: usage-pure bails when more than one
// write reaches the key binding (such as a conditional reassignment), while an unconditional
// overwrite resolves to its single reaching key. the conditional shape stays untouched with
// no imports - native semantics preserved
let k = 'at';
if (c) k = 'flat';
const arr = [1, 2];
export const r = arr[k];
