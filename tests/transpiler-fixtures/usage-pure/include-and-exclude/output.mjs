import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Chrome 95 has native `String.prototype.at` (so `include` forces `string/instance/at`) and lacks
// `Array.prototype.toSorted` (so `exclude` suppresses `array/instance/to-sorted`).
_atMaybeString('str').call('str', -1);
arr.toSorted();