// a call whose callee annotation is a function-type alias carries generic substitution into the return
// type: `direct()` resolves to `number[]` (`_atMaybeArray`) and `generic()[0]` resolves to `string` (`_includesMaybeString`).
type Direct = () => number[];
type Generic<T> = () => T[];
declare const direct: Direct;
declare const generic: Generic<string>;
const a = direct().at(0);
const b = generic()[0].includes('x');
export { a, b };
