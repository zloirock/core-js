import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _at from "@core-js/pure/actual/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2, _ref3;
// Union extends-side `K extends 'a' | 'b' ? K : never` retains matching keys (`a` -> `_atMaybeArray`,
// `b` -> `_includesMaybeString`) and filters non-matching key `c` (`r.c.at(0)` -> generic `_at`).
type Pick2<T> = { [K in keyof T as K extends 'a' | 'b' ? K : never]: T[K] };
declare const r: Pick2<{
  a: number[];
  b: string;
  c: number[];
}>;
_atMaybeArray(_ref = r.a).call(_ref, 0);
_includesMaybeString(_ref2 = r.b).call(_ref2, 'x');
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_at(_ref3 = r.c).call(_ref3, 0);