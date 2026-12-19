// The second position may be an iterator. Its first step must stay
// after the at read, even when the getter returns a fresh array.
export function read(item, rows) {
  const { slot: [{ at }, [next]] } = {
    item,
    rows,
    get slot() { return [this.item, this.rows]; },
  };
  return [at, next];
}
