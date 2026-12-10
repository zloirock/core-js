// 4-level nested destructure with two intermediate `ArrayPattern` wrappers over `globalThis`:
// without the array patterns `{ self: { Array: { from } } } = globalThis` emits `_Array$from`,
// whereas both array hops prevent treating `from` as `Array.from` (emitting only `{ self: _self }`).
const { self: [{ Array: [{ from }] }] } = globalThis;
from([1, 2, 3]);
