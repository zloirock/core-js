import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// The type guard narrows the parameter to a string only until the assignment.
// The cast hides a write of the array returned by split. The includes call
// must still work on that array.
export function hasPart(value: unknown) {
  if (typeof value !== 'string') return false;
  (value as any) = value.split(',');
  return value.includes('b');
}