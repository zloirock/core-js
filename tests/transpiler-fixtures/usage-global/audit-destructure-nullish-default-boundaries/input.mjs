// Nullish destructuring defaults (`undefined`, `void 0`, `null`) do not narrow the receiver, so
// each row keeps its generic instance imports; `instanceFree` only reaches `Object`, so `"keys" in`
// dispatches the static axis alone. Distinct method per line keeps each row attributable.
const { fromUndefined = undefined } = source;
export const a = fromUndefined.at(0);
const { fromVoid = void 0 } = source;
export const b = fromVoid.includes(1);
const { fromNull = null } = source;
export const c = fromNull.flatMap(f);
const [fromSlot = undefined] = source;
export const d = fromSlot.entries();
let instanceFree = null;
instanceFree ||= Object;
export const e = "keys" in instanceFree;
