import _Set from "@core-js/pure/actual/set/constructor";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// RestElement annotations (`...rest: Array<Set<number>>` and `...rest: Array<string>`):
// `rest[0]` resolves to `Set` (leaving `rest[0].at(0)` raw instead of generic `_at`), and
// `first`'s `rest[0].at(0)` narrows to `_atMaybeString`.
function process(...rest: Array<Set<number>>) {
  // @ts-expect-error probing that Set suppresses generic `.at` polyfill
  return rest[0].at(0);
}
process(new _Set([1]));
export function first(...rest: Array<string>) {
  var _ref;
  return _atMaybeString(_ref = rest[0]).call(_ref, 0);
}