import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// A discarded prefix does not make the getter's preceding read inert.
// The access must still run once before extracting the method.
let hits = 0;
const box = {
  get hit() {
    hits++;
    return 1;
  }
};
const at = _atMaybeString((0, {
  get slot() {
    box.hit;
    return 'abc';
  }
}).slot);
use(hits, at);