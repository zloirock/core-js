// Residual `Iterator.map` target reads the constructor alongside `from`, and reading `.name`
// off a destructured static (`Array.of`) injects `es.function.name` independently.
const box = {};
let from;
({ Iterator: { map: box.m, from } } = globalThis);
export const anchored = ['m' in box, typeof from];

const { of: { name: staticName } } = Array;
export const staticPonyfillMember = typeof staticName;
