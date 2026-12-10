// Inferred element `U` is substituted into the wrapped true branch `U[]`: `v.includes('a')` narrows
// to `_includesMaybeArray` and `v[0].at(0)` directly observes `U = string` (`_atMaybeString`).
type FlatOnce<T> = T extends (infer U)[] ? U[] : never;
declare const v: FlatOnce<string[]>;
v.includes('a');
v[0].at(0);
