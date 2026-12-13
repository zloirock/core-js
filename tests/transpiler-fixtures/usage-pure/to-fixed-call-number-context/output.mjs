import _toFixedMaybeNumber from "@core-js/pure/actual/number/instance/to-fixed";
var _ref;
// `Number(x)` narrows to number, so `.toFixed(2)` rewrites to `number/instance/to-fixed` while `.at(0)` stays untouched without generic instance rewrite.
_toFixedMaybeNumber(_ref = Number(x)).call(_ref, 2);
Number(x).at(0);