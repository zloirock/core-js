// Selecting between a realm arm (`globalThis`) and an opaque arm in usage-global injects
// `globalThis` and the `Map` family for `.Map.groupBy`, without injecting `es.array.of` for the opaque object.
function realm() { return globalThis; }
function opaque() { return { Array: { of() { return 'custom'; } } }; }
export function ctorStatic(flag) {
  return (flag ? realm() : opaque()).Map.groupBy([1, 2], value => value % 2);
}
