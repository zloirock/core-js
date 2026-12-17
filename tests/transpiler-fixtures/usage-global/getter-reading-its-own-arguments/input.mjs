// The getter receives no arguments. A read of the caller's first
// argument instead would select a different method receiver.
export function read(value) {
  const { slot: { at } } = { get slot() { return arguments[0] || []; } };
  return at;
}
