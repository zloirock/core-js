import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.json.parse";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A loop head destructures a method off a module binding that a type guard above narrows to a
// string, but an `await` stands between the guard and the loop, and the binding is assigned an
// array while the function is suspended. The loop sits in a function called at once from a
// declaration it shares with a static pattern. Nothing is rewritten in this mode: `at` adds
// both the array and the string modules, since the guard no longer describes the value.
let value = 'xy';
export async function read(ready) {
  if (typeof value !== 'string') return null;
  await ready;
  const {
      parse
    } = JSON,
    first = (() => {
      for (const {
        at
      } of [value]) return at;
    })();
  return [parse, first];
}
export const pending = read(0);
value = [[7, 8]];