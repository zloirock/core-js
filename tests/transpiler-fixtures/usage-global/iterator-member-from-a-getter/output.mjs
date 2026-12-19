import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// An assignment to a member still needs the method from the
// returned string, with the getter prefix evaluated once.
const box = {
  get hit() {
    effect();
  }
};
({
  slot: {
    [Symbol.iterator]: out.it
  }
} = {
  get slot() {
    box.hit;
    return 'abc';
  }
});