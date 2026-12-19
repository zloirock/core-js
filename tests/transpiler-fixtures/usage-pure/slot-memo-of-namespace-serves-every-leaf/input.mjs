// The nested namespace patterns share their captured receivers. The user's Model.prototype is an array,
// so findLast and toSorted also select array helpers.
export const { slot: { prototype: { at, flat } } } = { slot: (0, Array) };
export const { realm: { Array: { prototype: { fill, includes } } } } = { realm: (0, globalThis) };
const registry = { Model: { prototype: [1, 2] } };
export const { user: { Model: { prototype: { findLast, toSorted } } } } = { user: (0, registry) };
