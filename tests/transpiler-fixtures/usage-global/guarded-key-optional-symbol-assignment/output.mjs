import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Optional symbol key `globalThis.window?.Symbol.iterator` in assignment destructuring is the sole source of `es.symbol.iterator`.
export function read() {
  const list = {
    undefined: 23
  };
  let it;
  ({
    [globalThis.window?.Symbol.iterator]: it
  } = list);
  return typeof it;
}