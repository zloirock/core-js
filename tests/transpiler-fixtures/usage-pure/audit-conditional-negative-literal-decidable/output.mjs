import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Negative literal `-1` is evaluated in conditional type matching, picking `number[]` (`_atMaybeArray`)
// over `string` (`_atMaybeString`) or undecidable generic `_at`.
type IsNegOne<T> = T extends -1 ? number[] : string;
declare const x: IsNegOne<-1>;
export const r = _atMaybeArray(x).call(x, 0);