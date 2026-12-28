import _globalThis from "@core-js/pure/actual/global-this";
import _JSON$parse from "@core-js/pure/actual/json/parse";
import _Map from "@core-js/pure/actual/map";
// The aliases save Map before the store that replaces the global. Their declarations already import the
// pure Map, which carries groupBy, so neither read needs a guard or a separate import of the static.
const parse = _JSON$parse;
const Alias = _Map;
const Slot = _Map;
_globalThis.Map = {};
export function member(x) {
  return Alias.groupBy(x, y => y);
}
export function pattern(x) {
  const {
    groupBy
  } = Slot;
  return groupBy(x, y => y);
}
export { parse };