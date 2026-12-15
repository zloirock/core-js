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
// The loop writes a string to a captured array binding through a cast.
// The enclosing declaration initializes the closure. It gives no evidence
// that the receiver of at is still an array after the call.
export function first() {
  let value = ['initial'];
  const replace = () => {
    for (value as any of ['abc']) {}
  };
  replace();
  return value.at(0);
}