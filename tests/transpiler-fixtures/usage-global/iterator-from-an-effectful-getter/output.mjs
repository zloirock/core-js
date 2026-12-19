import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Reading hit invokes an accessor before the string is returned.
// Keep that read when assigning the iterator.
let hits = 0,
  it;
const box = {
  get hit() {
    hits++;
    return 1;
  }
};
({
  slot: {
    [Symbol.iterator]: it
  }
} = {
  get slot() {
    box.hit;
    return 'abc';
  }
});
use(it, hits);