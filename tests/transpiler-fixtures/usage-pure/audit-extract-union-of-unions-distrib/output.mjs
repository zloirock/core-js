import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// `Extract<U, T>` distributes over a union-of-unions via type-alias hops:
// `Outer = string | Inner` mixes `string` with array aliases so dropping `Extract` would widen
// both `.at` and `.includes` to generic helpers instead of `_atMaybeArray` / `_includesMaybeArray`.
type Inner = number[] | (number | boolean)[];
type Outer = string | Inner;
type Filtered = Extract<Outer, number[] | (number | boolean)[]>;
declare const v: Filtered;
_atMaybeArray(v).call(v, 0);
_includesMaybeArray(v).call(v, 1);