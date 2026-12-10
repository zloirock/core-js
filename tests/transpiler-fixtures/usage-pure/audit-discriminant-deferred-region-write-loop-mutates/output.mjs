import _at from "@core-js/pure/actual/instance/at";
// A discriminant field write (`s.kind = "b"`) inside a loop body invalidates the outer `s.kind === "a"`
// guard for subsequent iterations, so `s.arr.at(-1)` drops to generic `_at`.
interface VariantA {
  kind: "a";
  arr: number[];
}
interface VariantB {
  kind: "b";
  arr: string;
}
type V = VariantA | VariantB;
function loopMutates(s: V, cond: () => boolean) {
  if (s.kind === "a") {
    while (cond()) {
      var _ref;
      _at(_ref = s.arr).call(_ref, -1);
      // @ts-expect-error the write crosses the declared or narrowed type on purpose, and the read sees the runtime value
      s.kind = "b";
    }
  }
}