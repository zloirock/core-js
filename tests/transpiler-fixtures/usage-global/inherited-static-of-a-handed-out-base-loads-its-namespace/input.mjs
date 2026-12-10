// Handing out `Array`, `Object`, or `String` before subclassing loads each base's full namespace
// in usage-global (the pure twin locks inherited static resolution alongside the escaped bases).
export function listed(items) {
  const A = Array;
  hand(A);
  class Listed extends A {}
  return Listed.from(items);
}
export function keyed(pairs) {
  const O = Object;
  sink.held = O;
  class Keyed extends O {}
  return Keyed.entries(pairs);
}
export function coded() {
  const S = String;
  globalThis.held = S;
  class Coded extends S {}
  return Coded.fromCodePoint(65);
}
