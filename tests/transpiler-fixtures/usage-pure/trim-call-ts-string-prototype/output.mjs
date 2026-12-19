import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _trimMaybeString from "@core-js/pure/actual/string/instance/trim";
// Parameter typed `string` rewrites `.trim()` and `.at(0)` directly to `string/instance/*` helpers in pure mode.
function f(x: string) {
  _trimMaybeString(x).call(x);
  _atMaybeString(x).call(x, 0);
}