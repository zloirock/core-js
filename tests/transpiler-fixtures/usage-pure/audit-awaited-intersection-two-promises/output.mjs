import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// `Awaited<Promise<number[]> & Promise<string[]>>` unwraps both Promise arms into Array types,
// so `r.at(0)` and `r.includes('1')` narrow to Array helpers rather than bailing to generic or Promise.
async function twoProm() {
  type T = Promise<number[]> & Promise<string[]>;
  // @ts-expect-error a declaration inside a body, which tsc refuses, gives the row a value of a local type
  declare const r: Awaited<T>;
  _atMaybeArray(r).call(r, 0);
  _includesMaybeArray(r).call(r, '1');
}
twoProm();