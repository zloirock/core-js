import _Promise from "@core-js/pure/actual/promise";
// A parameter decorator evaluates outside the method body's `var Promise` and exposes `Promise`;
// the outer `new Promise(...)` remains unshadowed.
function hand(x) {
  return x;
}
class Decorated {
  m(@inject(hand(_Promise))
  p: any) {
    var Promise = 1;
    return [p, Promise];
  }
}
new Decorated().m(1);
new _Promise(function (r) {
  r(undefined);
});