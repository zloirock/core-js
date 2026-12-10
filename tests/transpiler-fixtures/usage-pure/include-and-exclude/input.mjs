// Chrome 95 has native `String.prototype.at` (so `include` forces `string/instance/at`) and lacks
// `Array.prototype.toSorted` (so `exclude` suppresses `array/instance/to-sorted`).
'str'.at(-1);
arr.toSorted();
