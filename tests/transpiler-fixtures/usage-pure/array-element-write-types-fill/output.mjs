import _fillMaybeArray from "@core-js/pure/actual/array/instance/fill";
// Filling through the alias changes the element type of the original array.
const origin = [[1], [2]];
const alias = origin;
_fillMaybeArray(alias).call(alias, "x");