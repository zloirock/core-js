import "core-js/modules/es.array.includes";
// Cast-wrapped object-pattern target writes stay raw while an independent read of
// another method on the same receiver keeps its polyfill.
const g1: number[] = [1];
({
  p: g1.at as any
} = {
  p: 1
});
export const r6 = g1.includes(1);