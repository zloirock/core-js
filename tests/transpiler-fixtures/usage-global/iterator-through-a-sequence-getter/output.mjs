import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Keep the getter in the selected literal and dispatch on
// its result even after a sequence prefix.
const box = {
  get hit() {
    effect();
  }
};
const {
  slot: {
    [Symbol.iterator]: it
  }
} = (0, {
  get slot() {
    box.hit;
    return 'abc';
  }
});
use(it);