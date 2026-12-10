import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// A dominating whole-binding reassign supplies the new element type (`string`), overriding the initial array element.
let replaced = [[1], [2]];
replaced = ['09'];
export const viaWholeReassign = _atMaybeString(_ref = replaced[0]).call(_ref, 0);