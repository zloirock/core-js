// A returned constructor escapes through its consumed call result and widens `Map` to the full
// namespace (`actual/map`) rather than constructor-only.
function hand(x) {
  globalThis.taken = x;
}
const identity = x => x;
hand(identity(Map));
export const grouped = Map.groupBy([1], x => x);
