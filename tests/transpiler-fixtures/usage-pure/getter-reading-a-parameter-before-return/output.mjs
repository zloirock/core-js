import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// The parameter can expose a getter or be null. The read before
// return must still run once, even when the return value is known.
export function read(box) {
  const at = _atMaybeString({
    get slot() {
      box.hit;
      return 'abc';
    }
  }.slot);
  return at;
}