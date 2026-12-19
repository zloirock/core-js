import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _Map from "@core-js/pure/actual/map/constructor";
// Nested instance destructuring assignment `({ y: { at: m } } = { y: [() => Map] })`: simplifies
// directly to `m = _atMaybeArray([() => _Map])`, substituting the polyfillable global `Map`
// inside the function value's body as well.
let m;
m = _atMaybeArray([() => _Map]);
export const out = m;