// The aliases save Map before the store that replaces the global. Their declarations already import the
// pure Map, which carries groupBy, so neither read needs a guard or a separate import of the static.
const { parse } = JSON, Alias = Map, { Map: Slot } = globalThis;
globalThis.Map = {};
export function member(x) {
  return Alias.groupBy(x, y => y);
}
export function pattern(x) {
  const { groupBy } = Slot;
  return groupBy(x, y => y);
}
export { parse };
