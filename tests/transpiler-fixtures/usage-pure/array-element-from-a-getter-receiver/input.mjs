// The array belongs to the getter. Capture its element before
// extracting at so that this.items stays on the original receiver.
export function read() {
  const { slot: [{ at }] } = {
    items: [7],
    get slot() { return [this.items]; },
  };
  return at;
}
