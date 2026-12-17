import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// The getter reads another accessor before returning the string.
// Keep the read and service the method of the returned value.
const box = {
  get hit() {
    hits++;
    return 1;
  }
};
const at = _atMaybeString({
  get slot() {
    box.hit;
    return 'abc';
  }
}.slot);
use(at);