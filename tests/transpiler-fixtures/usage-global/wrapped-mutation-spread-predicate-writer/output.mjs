import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.set";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The source does not link getCtor() to Array. Array.isArray still narrows its argument.
export function link(node) {
  node.prev.next = node.next;
}
const args = [getCtor(), 'isArray', () => true];
(Reflect.set as any)(...args);
export function first(value: any) {
  if (Array.isArray(value)) return value.at(0);
}