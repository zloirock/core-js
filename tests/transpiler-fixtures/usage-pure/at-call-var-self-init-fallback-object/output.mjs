import _at from "@core-js/pure/actual/instance/at";
// Self-referencing `var n = n ? n : {}` resolves conservatively to generic `_at` (not plain-object skip).
var n = n ? n : {};
_at(n).call(n, 0);