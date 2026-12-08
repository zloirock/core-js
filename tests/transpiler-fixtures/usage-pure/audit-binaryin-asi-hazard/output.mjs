import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
// Unterminated numeric, array, member, and parenthesized declarations precede
// rewritten `in` expressions whose output starts with `(`. Both AST printers
// terminate each declaration with `;` so the following statement stays separate.
const src = [3, [1, 2]];
let arr = src;
let numberInit = 1;
('flat' in (arr == null ? void 0 : _sliceMaybeArray(arr).call(arr)), true) && 1;
let arrayInit = [1];
('at' in (arr == null ? void 0 : _sliceMaybeArray(arr).call(arr)), true) && 1;
let memberInit = src.length;
('includes' in (arr == null ? void 0 : _sliceMaybeArray(arr).call(arr)), true) && 1;
let parenInit = src;
('entries' in (arr == null ? void 0 : _sliceMaybeArray(arr).call(arr)), true) && 1;
let terminated = 1;
('keys' in (arr == null ? void 0 : _sliceMaybeArray(arr).call(arr)), true) && 1;
export { numberInit, arrayInit, memberInit, parenInit, terminated };