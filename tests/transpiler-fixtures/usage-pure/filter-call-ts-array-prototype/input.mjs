// Parameter typed `number[]` rewrites `.filter` and `.at` directly to `array/instance/*` helpers in pure mode.
function f(x: number[]) {
  x.filter(Boolean);
  x.at(0);
}
