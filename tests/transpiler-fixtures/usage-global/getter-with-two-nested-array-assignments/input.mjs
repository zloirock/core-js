// Both positions contain fresh arrays. The first capture must also
// preserve the method in the second one without repeating the getter.
export function read(items) {
  let a, b;
  ({ slot: [[{ at: a }], [{ at: b }]] } = {
    items,
    get slot() { return [[this.items], [this.items]]; },
  });
  return [a, b];
}
