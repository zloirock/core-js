import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// Destructuring the first nested array preserves its array type for the includes call.
const [headSlot] = [[7], [8]];
export const viaDestructureSlot = _includesMaybeArray(headSlot).call(headSlot, 7);