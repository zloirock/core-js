// Repeated pattern leaves (`{ from, from: dup }`) share one property in the synthesized literal,
// while repeated outer hops (`{ JSON: { parse }, JSON: { stringify } }`) bail the synth and stay
// native off `_globalThis`; declarators extract per-prop and `for-of` handles alias keys.
function f({ Array: { from, from: dup } } = globalThis) {
  return [from, dup];
}
export { f };
function g({ JSON: { parse }, JSON: { stringify } } = globalThis) {
  return [parse, stringify];
}
export { g };
const { Array: { of }, Array: { isArray } } = globalThis;
let headOf, headAlias;
for (const { of: h1, ['of']: h2 } of [Array]) { headOf = h1; headAlias = h2; break; }
export const r = [of(1), isArray([]), typeof headOf, typeof headAlias, headOf === headAlias];
