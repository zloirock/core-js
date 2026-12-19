import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// Cast-wrapped object-pattern target writes stay raw while an independent read of
// another method on the same receiver keeps its polyfill.
const g1: number[] = [1];
({
  p: g1.at as any
} = {
  p: 1
});
export const r6 = _includesMaybeArray(g1).call(g1, 1);