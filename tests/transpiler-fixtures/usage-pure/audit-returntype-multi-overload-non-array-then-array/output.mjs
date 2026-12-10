import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Three ambient overload heads where only the last returns `number[]`: `declare const r:
// ReturnType<typeof fn>` relies solely on the annotation (no array literal init), narrowing `r.at(0)`
// to `_atMaybeArray` (picking the first head would yield `_atMaybeString`).
declare function fn(x: 'a'): string;
declare function fn(x: 'b'): boolean;
declare function fn(x: 'c'): number[];
declare const r: ReturnType<typeof fn>;
_atMaybeArray(r).call(r, 0);