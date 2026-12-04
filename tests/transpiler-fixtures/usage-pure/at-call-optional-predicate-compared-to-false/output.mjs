import _at from "@core-js/pure/actual/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// A true result and a skipped optional predicate both satisfy !== false, so input can still be an array or
// string.
// Comparing to true establishes that the predicate ran and narrowed the receiver to a string.
declare const obj: {
  isStr?(x: unknown): x is string;
};
export function notFalse(input: string | number[]) {
  if (obj.isStr?.(input) !== false) return _at(input).call(input, 0);
  return null;
}
export function isFalseElse(input: string | number[]) {
  if (obj.isStr?.(input) === false) return null;
  return _at(input).call(input, 1);
}
export function isTrue(input: string | number[]) {
  if (obj.isStr?.(input) === true) return _includesMaybeString(input).call(input, 'a');
  return null;
}