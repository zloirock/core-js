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
// The getter builds a fresh array by spreading its input. Read the
// element from that array without moving the spread out of the getter.
export function read(items) {
  const {
    slot: [{
      at
    }, next]
  } = {
    items,
    get slot() {
      return [...this.items];
    }
  };
  return [at, next];
}