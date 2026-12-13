import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _trimMaybeString from "@core-js/pure/actual/string/instance/trim";
// Nullable string `string | null` narrows optional calls `?.trim()` and `?.at(0)` to `string/instance/*` helpers in pure mode.
function f(s: string | null) {
  s == null ? void 0 : _trimMaybeString(s).call(s);
  s == null ? void 0 : _atMaybeString(s).call(s, 0);
}