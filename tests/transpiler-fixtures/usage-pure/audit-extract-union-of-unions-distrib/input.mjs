// `Extract<U, T>` distributes over a union-of-unions via type-alias hops:
// `Outer = string | Inner` mixes `string` with array aliases so dropping `Extract` would widen
// both `.at` and `.includes` to generic helpers instead of `_atMaybeArray` / `_includesMaybeArray`.
type Inner = number[] | (number | boolean)[];
type Outer = string | Inner;
type Filtered = Extract<Outer, number[] | (number | boolean)[]>;
declare const v: Filtered;
v.at(0);
v.includes(1);
