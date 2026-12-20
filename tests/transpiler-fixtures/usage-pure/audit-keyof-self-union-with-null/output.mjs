import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// `T[keyof T] | null` union: keyof-self folds to Array and the truthiness guard `if (v)` strips
// `null`, narrowing `v.includes(1)` to `_includesMaybeArray`.
declare const v: {
  a: number[];
  b: number[];
}[keyof {
  a: number[];
  b: number[];
}] | null;
if (v) _includesMaybeArray(v).call(v, 1);