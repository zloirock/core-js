// Self-referencing `var n = n ? n : {}` resolves conservatively to generic `_at` (not plain-object skip).
var n = n ? n : {};
n.at(0);
