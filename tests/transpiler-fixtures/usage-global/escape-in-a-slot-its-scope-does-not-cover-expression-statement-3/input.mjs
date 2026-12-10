// A parameter decorator evaluates outside the method body's `var Promise`, so `hand(Promise)` alone triggers `es.promise.*`.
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
