import _at from "@core-js/pure/actual/instance/at";
// The getter returns its own object. Reading the instance method must keep
// that receiver even when the caller has a different this.
export function read() {
  const at = _at({
    at: 42,
    get slot() {
      return this;
    }
  }.slot);
  return at;
}