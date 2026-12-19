// A parameter pattern reads `Map.groupBy` through `= globalThis` and keeps its inner `= Object` default live.
export function grouped({ Map: { groupBy } = Object } = globalThis) {
  return groupBy;
}
