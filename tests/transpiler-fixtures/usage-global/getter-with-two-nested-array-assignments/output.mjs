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
// Both positions contain fresh arrays. The first capture must also
// preserve the method in the second one without repeating the getter.
export function read(items) {
  let a, b;
  ({
    slot: [[{
      at: a
    }], [{
      at: b
    }]]
  } = {
    items,
    get slot() {
      return [[this.items], [this.items]];
    }
  });
  return [a, b];
}