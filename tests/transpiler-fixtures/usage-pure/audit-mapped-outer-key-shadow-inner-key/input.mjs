// Outer mapped type's `K` is shadowed by the inner mapped type's `K`: inside `Inner`, `K` binds
// to `'inside'` (true branch -> `string` -> `_atMaybeString`), not outer `'a'` (which would take
// the false branch `T[K]` -> `number[]` -> `_atMaybeArray`).
type Inner<T> = { [K in keyof T]: K extends 'inside' ? string : T[K] };
type Wrap<T> = { [K in keyof T]: Inner<{ inside: T[K] }> };
declare const r: Wrap<{ a: number[] }>;
r.a.inside.at(0);
