import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// A returned constructor escapes through its consumed call result and widens `Map` to the full
// namespace (`actual/map`) rather than constructor-only.
function hand(x) {
  _globalThis.taken = x;
}
const identity = x => x;
hand(identity(_Map));
export const grouped = _Map$groupBy([1], x => x);