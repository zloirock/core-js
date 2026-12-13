// Nullable string `string | null` narrows optional calls `?.trim()` and `?.at(0)` to `string/instance/*` helpers in pure mode.
function f(s: string | null) {
  s?.trim();
  s?.at(0);
}
