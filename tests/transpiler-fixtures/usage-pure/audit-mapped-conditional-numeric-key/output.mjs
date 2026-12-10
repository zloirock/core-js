import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
var _ref, _ref2;
// Mapped-type rename with `K extends string ? K : never` keeps string key `items` (`_atMaybeArray`)
// and filters out numeric literal key `0` (so `r[0].includes('a')` falls back to generic `_includes`).
type StringOnly<T> = { [K in keyof T as K extends string ? K : never]: T[K] };
declare const r: StringOnly<{
  items: string[];
  0: string[];
}>;
_atMaybeArray(_ref = r.items).call(_ref, 0);
_includes(_ref2 = r[0]).call(_ref2, 'a');