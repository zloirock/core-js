import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.push";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Each `for-of` over a mixed literal injects `es.array.of` independently of `for-of`'s `es.array.from`.
export function read() {
  const seen = [];
  for (var {
    of
  } of [Array, {
    of: 'mine'
  }]) seen.push(typeof of);
  for (let {
    of
  } of [{
    of: 'first'
  }, Array]) seen.push(typeof of);
  for (const {
    of
  } of [Array, {
    of: undefined
  }]) seen.push(typeof of);
  return seen;
}