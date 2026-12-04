import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// The TypeScript interface retains its rest parameter. An independent array-typed includes call uses the array
// helper.
interface I {
  m(...args: number[]): void;
}
declare const arr: number[];
_includesMaybeArray(arr).call(arr, 1);