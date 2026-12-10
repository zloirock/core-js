import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// Outer alias type-param `K` is shadowed by the mapped type's inner `K` binding. Distinct field
// types (`items: number[]`, `label: string`) prove per-key lookup maps each field to its own type.
type Wrap<K> = { [K in keyof {
  items: number[];
  label: string;
}]: {
  items: number[];
  label: string;
}[K] };
declare const r: Wrap<symbol>;
_atMaybeArray(_ref = r.items).call(_ref, 0);
_includesMaybeString(_ref2 = r.label).call(_ref2, 'foo');