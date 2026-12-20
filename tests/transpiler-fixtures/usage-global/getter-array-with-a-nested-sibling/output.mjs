import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The second position may be an iterator. Its first step must stay
// after the at read, even when the getter returns a fresh array.
export function read(item, rows) {
  const {
    slot: [{
      at
    }, [next]]
  } = {
    item,
    rows,
    get slot() {
      return [this.item, this.rows];
    }
  };
  return [at, next];
}