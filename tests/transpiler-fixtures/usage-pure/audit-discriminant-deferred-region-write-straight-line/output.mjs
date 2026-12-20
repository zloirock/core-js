import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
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
    var _ref;
    _includesMaybeArray(_ref = s.arr).call(_ref, 1);
  }
}