import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.values";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.dom-collections.values";
// The iterator can supply a different object from the stored element.
// A completed assignment does not establish the realm as the receiver.
export function read() {
  const custom = {
    Object: {
      values() {
        return [99];
      }
    }
  };
  Array.prototype[Symbol.iterator] = function* () {
    yield custom;
  };
  let g = {
    Object: {
      values() {
        return [88];
      }
    }
  };
  try {
    [g] = [globalThis];
  } finally {}
  return g.Object.values({
    a: 1
  })[0];
}