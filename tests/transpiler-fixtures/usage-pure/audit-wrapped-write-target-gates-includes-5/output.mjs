import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// Cast-wrapped object-pattern target writes with defaults stay raw while an
// independent read of another method on the same receiver keeps its polyfill.
const g3: number[] = [2];
({
  q: (g3.at as any) = 2
} = {});
export const r8 = _includesMaybeArray(g3).call(g3, 2);