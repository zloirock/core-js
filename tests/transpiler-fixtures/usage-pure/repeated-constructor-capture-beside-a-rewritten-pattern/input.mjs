// Splitting the declaration at JSON.parse must keep the capture inside the function.
// Supply Map.groupBy for the original Map, including after restoration, but call
// the replacement's own method while it occupies the global slot.
export function f(x) {
  const { parse } = JSON,
    S = Map;
  return [parse, S.groupBy(x, y => y)];
}
export function patch(v) {
  globalThis.Map = v;
}
