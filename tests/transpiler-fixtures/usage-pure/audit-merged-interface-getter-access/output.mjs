import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// A getter exposed on a class through a merged interface resolves to its return type on access.
// Declaring the paired setter BEFORE the getter verifies that write-only setters are skipped
// instead of shadowing the getter (`c.items` -> `_atMaybeArray`, `c.label` -> `_includesMaybeString`).
class C {
  foo() {}
}
interface C {
  set items(v: number[]);
  get items(): number[];
  get label(): string;
}
const c = new C();
export const a = _atMaybeArray(_ref = c.items).call(_ref, 0);
export const b = _includesMaybeString(_ref2 = c.label).call(_ref2, "x");