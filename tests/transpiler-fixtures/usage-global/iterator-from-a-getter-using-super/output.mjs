import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The super read must stay on the getter's home object. Extract
// the iterator from the value returned by the getter.
export function read(proto) {
  const {
    slot: {
      [Symbol.iterator]: it
    }
  } = {
    __proto__: proto,
    get slot() {
      return super.x;
    }
  };
  return it;
}