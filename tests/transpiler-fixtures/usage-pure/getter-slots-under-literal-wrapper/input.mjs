// Getter slots on a literal wrapper stay native in usage-pure without synthesized identity guards;
// only the returned `globalThis` inside the first getter substitutes to its pure binding.
export function read(second) {
  const { set: { WeakSet: weak }, map: { Promise: promise } } = {
    get set() { return globalThis; },
    get map() { return second; },
  };
  return [weak, promise];
}
