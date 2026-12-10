import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// In `U extends [infer X, X]`, the second `X` resolves to the outer `type X = string`, not `infer X`:
// `Wrap<[number, string]>` matches (`number[]` -> `_atMaybeArray`), while `Wrap<[number, number]>` is `never` (unrewritten).
type X = string;
type Wrap<U> = U extends [infer X, X] ? X[] : never;
declare const v1: Wrap<[number, string]>;
declare const v2: Wrap<[number, number]>;
_atMaybeArray(v1).call(v1, 0);
// @ts-expect-error v2 has type never; leaving it raw proves [number, number] failed to match [infer X, outer X]
v2.at(0);