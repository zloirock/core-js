import "core-js/modules/es.reflect.set";
import "core-js/modules/es.array.at";
// The source does not link getCtor() to Array. Array.isArray still narrows its argument.
const key = 'set';
Reflect[key]!(getCtor(), 'isArray', () => true);
export function first(value: any) {
  if (Array.isArray(value)) return value.at(0);
}