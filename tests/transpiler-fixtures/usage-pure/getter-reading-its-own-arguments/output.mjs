import _at from "@core-js/pure/actual/instance/at";
// The getter receives no arguments. A read of the caller's first
// argument instead would select a different method receiver.
export function read(value) {
  const at = _at({
    get slot() {
      return arguments[0] || [];
    }
  }.slot);
  return at;
}