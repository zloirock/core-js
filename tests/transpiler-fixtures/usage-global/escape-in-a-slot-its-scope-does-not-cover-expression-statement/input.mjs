// Parameter default evaluates in outer scope before body `var Map`, so `hand(Map)` alone triggers `es.map.*`.
function hand(x) {
  return x;
}
function withDefault(x = hand(Map)) {
  var Map = 1;
  return [x, Map];
}
withDefault();
