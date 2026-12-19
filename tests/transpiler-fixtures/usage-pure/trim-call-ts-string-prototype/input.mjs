// Parameter typed `string` rewrites `.trim()` and `.at(0)` directly to `string/instance/*` helpers in pure mode.
function f(x: string) {
  x.trim();
  x.at(0);
}
