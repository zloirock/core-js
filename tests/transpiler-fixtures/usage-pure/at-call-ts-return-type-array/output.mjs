import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Function return annotation `: number[]` narrows an opaque body.
declare const raw: any;
function getArr(): number[] {
  return raw;
}
_atMaybeArray(_ref = getArr()).call(_ref, -1);