import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A cyclic self-reading cursor walk beside a getter-bearing sibling read in a
// for-of head settles without overflowing the stack and loads the iterator modules.
const list = {
  head: null,
  tail: {
    value: null,
    get v() {
      return this.value;
    }
  }
};
export function step(visit) {
  while (list.head) list.head = list.head.next;
  for (const {
    id
  } of [list.tail.value]) visit(id);
}