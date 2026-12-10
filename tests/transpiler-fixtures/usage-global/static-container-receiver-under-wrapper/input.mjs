// A receiver read off an in-place container wrapper resolves its constructor and injects that static.
// Distinct non-`from` statics keep all four wrapper forms observable and unmasked by ArrayPattern.
let hits = 0;
function once() { hits += 1; return { w: Object }; }
const { w: { of: nestedHop } } = { w: ({ w: Array }).w };
const [{ assign: arrayWrapped }] = [({ w: Object }).w];
const { w: { entries: effectful } } = { w: once().w };
const { w: { values: indexed } } = { w: [Object][0] };
export { nestedHop, arrayWrapped, effectful, indexed, hits };
