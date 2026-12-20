// The iterator can supply a different object from the stored element.
// A completed assignment does not establish the realm as the receiver.
export function read() {
  const custom = { Object: { values() { return [99]; } } };
  Array.prototype[Symbol.iterator] = function* () { yield custom; };
  let g = { Object: { values() { return [88]; } } };
  try { [g] = [globalThis]; } finally {}
  return g.Object.values({ a: 1 })[0];
}
