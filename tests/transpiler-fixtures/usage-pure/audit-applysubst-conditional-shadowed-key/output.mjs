import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref, _ref2;
// Conditional type uses outer `K` as the substituted parameter while the inner mapped type
// shadows `K` (`[K in 'a' | 'b' as ...]`): outer `K = 'narrow'` must not overwrite the inner-bound `K`.
type ShadowedRenameProbe<K extends string> = K extends 'narrow' ? { [K in 'a' | 'b' as `p_${K}`]: number[] } : never;
declare const narrowed: ShadowedRenameProbe<'narrow'>;
_atMaybeArray(_ref = narrowed['p_a']).call(_ref, 0);
_includesMaybeArray(_ref2 = narrowed['p_b']).call(_ref2, 1);