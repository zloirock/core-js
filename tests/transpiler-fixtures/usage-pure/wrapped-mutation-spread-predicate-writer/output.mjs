import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
// The source does not link getCtor() to Array. Array.isArray still narrows its argument.
export function link(node) {
  node.prev.next = node.next;
}
const args = [getCtor(), 'isArray', () => true];
_Reflect$set(...args);
export function first(value: any) {
  if (Array.isArray(value)) return _atMaybeArray(value).call(value, 0);
}