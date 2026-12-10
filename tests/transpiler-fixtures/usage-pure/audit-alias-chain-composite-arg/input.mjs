// chained generic aliases with a composite type parameter: `A<T> = B<T[]>; B<U> = U[]`.
// when resolving `A<string>`, deep alias substitution resolves `string[][]` so the first two
// `.at(0)` hops emit `_atMaybeArray` and the third hop observes the substituted `string` (`_atMaybeString`).
type A<T> = B<T[]>;
type B<U> = U[];
declare const x: A<string>;
x.at(0)?.at(0)?.at(0);
