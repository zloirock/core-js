import _Map from "@core-js/pure/actual/map";
// Parameter default evaluates in outer scope before body `var Map`; outer `new Map()` shares the pure `Map` binding.
function hand(x) {
  return x;
}
function withDefault(x = hand(_Map)) {
  var Map = 1;
  return [x, Map];
}
withDefault();
new _Map();