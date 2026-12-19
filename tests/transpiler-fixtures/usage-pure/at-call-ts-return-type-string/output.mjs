import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// Function return annotation `: string` narrows an opaque body.
declare const raw: any;
function getStr(): string {
  return raw;
}
_atMaybeString(_ref = getStr()).call(_ref, -1);