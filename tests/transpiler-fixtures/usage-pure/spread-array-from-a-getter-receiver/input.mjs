// The getter builds a fresh array by spreading its input. Read the
// element from that array without moving the spread out of the getter.
export function read(items) {
  const { slot: [{ at }, next] } = {
    items,
    get slot() { return [...this.items]; },
  };
  return [at, next];
}
