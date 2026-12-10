// Nested instance destructuring assignment `({ y: { at: m } } = { y: [() => Map] })`: simplifies
// directly to `m = _atMaybeArray([() => _Map])`, substituting the polyfillable global `Map`
// inside the function value's body as well.
let m;
({ y: { at: m } } = { y: [() => Map] });
export const out = m;
