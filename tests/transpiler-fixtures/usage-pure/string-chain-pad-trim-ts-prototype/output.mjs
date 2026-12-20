import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _padStartMaybeString from "@core-js/pure/actual/string/instance/pad-start";
import _trimMaybeString from "@core-js/pure/actual/string/instance/trim";
// Chained `string` calls `.padStart().trim().at(0)` preserve `string` type and rewrite each call to `string/instance/*` in pure mode.
function f(s: string) {
  var _ref, _ref2;
  _atMaybeString(_ref = _trimMaybeString(_ref2 = _padStartMaybeString(s).call(s, 10, "0")).call(_ref2)).call(_ref, 0);
}