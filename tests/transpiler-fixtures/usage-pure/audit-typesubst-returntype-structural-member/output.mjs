import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2;
// The function type's inner T shadows the supplied array type, leaving r.x.at generic. The unshadowed alias
// supplies an array for includes.

type Shadowed<T> = <T>() => {
  x: T;
};
declare const r: ReturnType<Shadowed<string[]>>;

// signature-local <T> shadowed -> r.x is unknown -> no wrong array-Maybe helper injected
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_at(_ref = r.x).call(_ref, 0);
type AliasT<T> = () => {
  x: T;
};
declare const r2: ReturnType<AliasT<string[]>>;

// alias-level T (no inner <T>) IS the structural return type -> real array narrow
_includesMaybeArray(_ref2 = r2.x).call(_ref2, "a");