import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A dynamic computed sibling beside `Array.of` in a `for-of` realm head keeps `es.array.of`
// observable independently of `for-of` syntax's `es.array.from`.
export function read(key) {
  for (const {
    globalThis: {
      [key]: value,
      Array: {
        of
      }
    }
  } of [globalThis]) return [value, of];
}