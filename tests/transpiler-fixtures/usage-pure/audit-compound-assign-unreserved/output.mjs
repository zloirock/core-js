import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref2;
// Compound assignment to `_ref` alone reserves that identifier, so the plugin's
// generated temporary picks `_ref2`.
_ref += 10;
_atMaybeArray(_ref2 = [1, 2, 3]).call(_ref2, 0);