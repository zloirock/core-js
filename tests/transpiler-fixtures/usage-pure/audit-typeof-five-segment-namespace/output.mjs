import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Extreme-depth namespace lookup (5 segments): `typeof L1.L2.L3.L4.fn` resolves through all
// segments without an initializer mask so `r.at(0)` narrows to `_atMaybeArray`.
declare namespace L1 {
  namespace L2 {
    namespace L3 {
      namespace L4 {
        function fn(): number[];
      }
    }
  }
}
declare const r: ReturnType<typeof L1.L2.L3.L4.fn>;
_atMaybeArray(r).call(r, 0);