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
// The assignment stores the closure in replace. Only the loop head writes
// to value, whose annotation leaves its type open. The at call needs to
// handle the string from the loop as well as the initial array.
export function first() {
  let value: any = ['initial'];
  let replace;
  replace = () => {
    for (value as any of ['abc']) {}
  };
  replace();
  return value.at(0);
}