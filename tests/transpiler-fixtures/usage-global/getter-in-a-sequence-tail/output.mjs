import "core-js/modules/es.string.at";
// A discarded prefix does not make the getter's preceding read inert.
// The access must still run once before extracting the method.
let hits = 0;
const box = {
  get hit() {
    hits++;
    return 1;
  }
};
const {
  slot: {
    at
  }
} = (0, {
  get slot() {
    box.hit;
    return 'abc';
  }
});
use(hits, at);