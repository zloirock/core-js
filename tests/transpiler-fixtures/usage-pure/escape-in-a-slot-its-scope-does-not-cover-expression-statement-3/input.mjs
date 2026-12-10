// A parameter decorator evaluates outside the method body's `var Promise` and exposes `Promise`;
// the outer `new Promise(...)` remains unshadowed.
function hand(x) {
  return x;
}
class Decorated {
  m(@inject(hand(Promise)) p: any) {
    var Promise = 1;
    return [p, Promise];
  }
}
new Decorated().m(1);
new Promise(function (r) {
  r(undefined);
});
