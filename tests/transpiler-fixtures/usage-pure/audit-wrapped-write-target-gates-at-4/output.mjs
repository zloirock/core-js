import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Cast-wrapped array-pattern target writes stay raw while an independent read of
// another method on the same receiver keeps its polyfill.
const g2: string[] = ["s"];
[g2.includes as any] = [3];
export const r7 = _atMaybeArray(g2).call(g2, 0);