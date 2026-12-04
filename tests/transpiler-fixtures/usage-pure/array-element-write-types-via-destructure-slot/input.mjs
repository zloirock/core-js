// Destructuring the first nested array preserves its array type for the includes call.
const [headSlot] = [[7], [8]];
export const viaDestructureSlot = headSlot.includes(7);
