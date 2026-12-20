import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
var _ref, _ref2;
// Distributive conditional rename with template check `K extends `${string}_id` ? K : never`
// keeps `user_id` (`_atMaybeArray`) and filters `label` (`r.label.includes(1)` -> generic `_includes`).
type FilterIds<T> = { [K in keyof T as K extends `${string}_id` ? K : never]: T[K] };
declare const r: FilterIds<{
  user_id: number[];
  label: number[];
}>;
_atMaybeArray(_ref = r.user_id).call(_ref, 0);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_includes(_ref2 = r.label).call(_ref2, 1);