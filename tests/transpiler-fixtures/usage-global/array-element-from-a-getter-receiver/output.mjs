import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The array belongs to the getter. Capture its element before
// extracting at so that this.items stays on the original receiver.
export function read() {
  const {
    slot: [{
      at
    }]
  } = {
    items: [7],
    get slot() {
      return [this.items];
    }
  };
  return at;
}