import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The nested pattern assigns the iterator member to box.iterator and retains its default. Usage-global loads
// Symbol.iterator and its dependencies.
export const box = {};
({
  globalThis: {
    Array: {
      prototype: {
        [Symbol.iterator]: box.iterator = null
      }
    }
  }
} = globalThis);