import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The getter receives its own arguments object. The enclosing
// arrow has no arguments binding to move the read into.
export const read = () => {
  const {
    slot: {
      [Symbol.iterator]: it
    }
  } = {
    get slot() {
      return arguments;
    }
  };
  return it;
};