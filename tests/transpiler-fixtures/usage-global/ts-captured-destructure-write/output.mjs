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
// A call can run a destructuring assignment before its position in the file.
// The cast on the target must not hide the array when choosing support for at.
export function first() {
  let value = 'initial';
  replace();
  return value.at(0);
  function replace() {
    [value as any] = [[10]];
  }
}