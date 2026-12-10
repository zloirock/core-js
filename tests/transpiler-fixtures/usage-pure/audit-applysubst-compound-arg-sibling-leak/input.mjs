// chained generic alias `Outer<T> = Inner<T[]>; Inner<U> = U[]` at `Outer<string>` resolves to
// `string[][]`: `r.at(0)` (`_atMaybeArray`), `r[0].includes('x')` (`_includesMaybeArray`), and
// `r[0][0].at(0)` (`_atMaybeString`) lock both array nesting levels and the substituted `string`.
type Inner<U> = U[];
type Outer<T> = Inner<T[]>;
declare const r: Outer<string>;
r.at(0);
r[0].includes('x');
r[0][0].at(0);
