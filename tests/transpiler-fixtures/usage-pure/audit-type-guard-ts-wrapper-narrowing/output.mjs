import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// `instanceof` narrowing looks through `as` and `!` TS wrappers on the LHS so an `unknown`
// binding narrows to `_atMaybeArray` / `_includesMaybeArray` without any cast on the receiver.
declare const x: unknown;
declare const y: unknown;
function f() {
  // @ts-expect-error narrowing through (x as any) instanceof Array is the shape under test
  if (x as any instanceof Array) _atMaybeArray(x).call(x, 0);
  if (y! instanceof Array) _includesMaybeArray(y).call(y, 1);
}