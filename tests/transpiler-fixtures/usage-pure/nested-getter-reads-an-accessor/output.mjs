import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// A read in the getter body runs another getter. Keep its effect once
// and dispatch on the returned string.
let hits = 0;
const box = {
  get hit() {
    hits++;
    return 1;
  }
};
const {
    outer: {
      slot: _ref
    }
  } = {
    outer: {
      get slot() {
        box.hit;
        return 'abc';
      }
    }
  },
  at = _atMaybeString(_ref);
use(hits, at);