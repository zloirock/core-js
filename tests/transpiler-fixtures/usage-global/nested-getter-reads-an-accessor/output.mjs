import "core-js/modules/es.string.at";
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
    slot: {
      at
    }
  }
} = {
  outer: {
    get slot() {
      box.hit;
      return 'abc';
    }
  }
};
use(hits, at);