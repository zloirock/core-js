import _fillMaybeArray from "@core-js/pure/actual/array/instance/fill";
import _includes from "@core-js/pure/actual/instance/includes";
var _ref;
// Filling an alias writes strings into the original array. Its elements can no longer select the array-only
// includes helper.
const origin = [[1], [2]];
const alias = origin;
_fillMaybeArray(alias).call(alias, "x");
export const viaAliasedMutation = _includes(_ref = origin[0]).call(_ref, 9);