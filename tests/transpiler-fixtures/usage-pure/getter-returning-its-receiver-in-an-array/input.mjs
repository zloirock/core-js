// The object in the first position is the getter receiver.
// A detached return would pair the method with the caller instead.
export function read() {
  const { slot: [{ at }] } = { at: 42, get slot() { return [this]; } };
  return at;
}
