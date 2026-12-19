import "core-js/modules/es.string.at";
// The getter reads another accessor before returning the string.
// Keep the read and service the method of the returned value.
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
} = {
  get slot() {
    box.hit;
    return 'abc';
  }
};
use(at);