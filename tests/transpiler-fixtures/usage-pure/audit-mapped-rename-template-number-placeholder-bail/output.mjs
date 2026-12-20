import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2, _ref3, _ref4;
// Decimal, exponential, and leading-zero keys match `id_${number}` (`_atMaybeArray` /
// `_includesMaybeArray`), while alphabetic `id_abc` is filtered out (generic `_at`).
type Pick2<T> = { [K in keyof T as K extends `id_${number}` ? K : never]: T[K] };
declare const r: Pick2<{
  id_42: string[];
  id_7e1: number[];
  id_08: string[];
  id_abc: string[];
  other: symbol;
}>;
_atMaybeArray(_ref = r.id_42).call(_ref, 0);
_includesMaybeArray(_ref2 = r.id_7e1).call(_ref2, 1);
_atMaybeArray(_ref3 = r.id_08).call(_ref3, -1);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_at(_ref4 = r.id_abc).call(_ref4, 0);