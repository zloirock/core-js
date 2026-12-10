// Discriminated union narrow on generic alias `Foo<string>`: `if (x.kind === 'a')` narrows to
// `{ kind: 'a'; val: T[] }` and carries `T = string` so `x.val` emits `_includesMaybeArray` and
// `x.val[0]` emits `_atMaybeString`.
type Foo<T> = { kind: 'a'; val: T[] } | { kind: 'b'; val: T };
declare const x: Foo<string>;
if (x.kind === 'a') {
  x.val.includes('a');
  x.val[0].at(0);
}
