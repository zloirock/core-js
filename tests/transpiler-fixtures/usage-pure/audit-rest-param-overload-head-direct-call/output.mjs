import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// Direct call against rest-param overload heads with an opaque implementation body `impl(a)`:
// the overload heads narrow `f().at(0)` to `_atMaybeString` (falling back to the implementation
// signature or opaque body would degrade to generic `_at`).
declare function impl(a: any[]): any;
function f(...a: number[]): string;
function f(...a: string[]): string;
function f(...a: any[]): any {
  return impl(a);
}
_atMaybeString(_ref = f()).call(_ref, 0);