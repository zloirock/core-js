import _includes from "@core-js/pure/actual/instance/includes";
// The type guard narrows the parameter to a string only until the assignment.
// The cast hides a write of the array returned by split. The includes call
// must still work on that array.
export function hasPart(value: unknown) {
  if (typeof value !== 'string') return false;
  (value as any) = value.split(',');
  return _includes(value).call(value, 'b');
}