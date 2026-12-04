import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The outer class extends the global Array despite the namespace's local Array.
namespace N {
  export const Array: any = null;
}
class C extends Array<number> {}
declare const c: C;
_atMaybeArray(c).call(c, 0);