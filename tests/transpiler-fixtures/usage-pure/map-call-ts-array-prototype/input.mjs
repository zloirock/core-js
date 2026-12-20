// Parameter typed `number[]` rewrites `.map` and `.at` directly to `array/instance/*` helpers in pure mode.
function f(x: number[]) {
  x.map(String);
  x.at(0);
}
