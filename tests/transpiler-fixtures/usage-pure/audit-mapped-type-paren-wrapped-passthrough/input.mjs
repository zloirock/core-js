// Passthrough recognition for `{ [K in keyof T]: (T[K]) }` with parenthesized body type:
// `declare const x: Items` relies solely on the annotation (no `= []` initializer) so both
// parsers must peel the paren to narrow `x.at(-1)` to `_atMaybeArray`.
type Container<T> = { [K in keyof T]: (T[K]) };
type Items = Container<{ items: number[] }>['items'];
declare const x: Items;
x.at(-1);
