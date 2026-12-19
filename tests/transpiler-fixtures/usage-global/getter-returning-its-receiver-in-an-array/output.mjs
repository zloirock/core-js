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
// The object in the first position is the getter receiver.
// A detached return would pair the method with the caller instead.
export function read() {
  const {
    slot: [{
      at
    }]
  } = {
    at: 42,
    get slot() {
      return [this];
    }
  };
  return at;
}