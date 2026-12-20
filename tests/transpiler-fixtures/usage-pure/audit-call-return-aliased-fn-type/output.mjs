import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// a call whose callee annotation is a function-type alias carries generic substitution into the return
// type: `direct()` resolves to `number[]` (`_atMaybeArray`) and `generic()[0]` resolves to `string` (`_includesMaybeString`).
type Direct = () => number[];
type Generic<T> = () => T[];
declare const direct: Direct;
declare const generic: Generic<string>;
const a = _atMaybeArray(_ref = direct()).call(_ref, 0);
const b = _includesMaybeString(_ref2 = generic()[0]).call(_ref2, 'x');
export { a, b };