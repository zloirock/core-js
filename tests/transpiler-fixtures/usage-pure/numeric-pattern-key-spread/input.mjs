// An unresolved numeric slot keeps the runtime owner of Array.of.
const shifted = [...src, globalThis];
const { 0: unknown } = shifted;
export const alsoKept = unknown.Array.of(1);
