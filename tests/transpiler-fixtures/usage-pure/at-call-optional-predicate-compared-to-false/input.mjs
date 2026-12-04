// A true result and a skipped optional predicate both satisfy !== false, so input can still be an array or
// string.
// Comparing to true establishes that the predicate ran and narrowed the receiver to a string.
declare const obj: { isStr?(x: unknown): x is string };
export function notFalse(input: string | number[]) {
  if (obj.isStr?.(input) !== false) return input.at(0);
  return null;
}
export function isFalseElse(input: string | number[]) {
  if (obj.isStr?.(input) === false) return null;
  return input.at(1);
}
export function isTrue(input: string | number[]) {
  if (obj.isStr?.(input) === true) return input.includes('a');
  return null;
}
