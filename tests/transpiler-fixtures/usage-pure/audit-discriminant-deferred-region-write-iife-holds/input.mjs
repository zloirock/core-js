// An IIFE runs synchronously before the following `s.kind = "b"` write, so the outer `s.kind === "a"`
// discriminant narrow holds inside the IIFE (`_atMaybeArray`).
interface VariantA {
  kind: "a";
  arr: number[];
}
interface VariantB {
  kind: "b";
  arr: string;
}
type V = VariantA | VariantB;
function iifeHolds(s: V) {
  if (s.kind === "a") {
    (() => {
      s.arr.at(-1);
    })();
  }
  s.kind = "b";
}
