import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// `typeof Helper` resolves to the class declaration so `ReturnType<typeof Helper.factory>`
// narrows a declared binding to Array (`_atMaybeArray`) without initializer masking.
class Helper {
  static factory(): number[] {
    return [1, 2, 3];
  }
}
declare const r: ReturnType<typeof Helper.factory>;
_atMaybeArray(r).call(r, 0);