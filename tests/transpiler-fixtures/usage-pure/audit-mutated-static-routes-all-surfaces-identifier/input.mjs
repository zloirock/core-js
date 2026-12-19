// A nested realm destructure runs before the later static write and captures the pre-write value.
const { Map: { set: setAlias } } = globalThis;
Map.set = setPatch;
export const r9 = setAlias;
