// Usage-global conservatively injects `es.array.of` when a getter returns `Array`
// (keeping the getter-backed head read native is locked by the pure twin).
const out = [];
const observed = { get w() { out.push('got'); return Array; } };
for (const { from, of } of [observed.w]) out.push(typeof from, typeof of);
export { out };
