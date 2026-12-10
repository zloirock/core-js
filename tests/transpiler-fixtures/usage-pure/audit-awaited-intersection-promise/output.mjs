import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// `Awaited<Promise<number[]> & { tag: 'arr' }>` unwraps the Promise arm to `number[]` and drops the
// plain object tag arm, narrowing both `r.at(0)` and `r.includes(1)` to Array helpers.
async function isectAwait() {
  type Tagged = Promise<number[]> & {
    tag: 'arr';
  };
  type Result = Awaited<Tagged>;
  // @ts-expect-error a declaration inside a body, which tsc refuses, gives the row a value of a local type
  declare const r: Result;
  _atMaybeArray(r).call(r, 0);
  _includesMaybeArray(r).call(r, 1);
}
isectAwait();