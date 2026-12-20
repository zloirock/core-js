// Straight-line read under an unmutated `s.kind === "a"` discriminant guard narrows to `_includesMaybeArray`.
interface VariantA {
  kind: "a";
  arr: number[];
}
interface VariantB {
  kind: "b";
  arr: string;
}
type V = VariantA | VariantB;
function straightLine(s: V) {
  if (s.kind === "a") {
    s.arr.includes(1);
  }
}
