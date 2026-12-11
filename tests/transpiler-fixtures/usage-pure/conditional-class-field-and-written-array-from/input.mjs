// Read the conditional own field once and use the Array.from ponyfill only for the inherited original.
const key = globalThis.ownFrom ? 'from' : 'other';
class List extends Array { static [key] = () => ['own']; }
export const patch = globalThis.patchFrom ? (Array.from = () => ['patched']) : null;
export const value = List.from([7])[0];
