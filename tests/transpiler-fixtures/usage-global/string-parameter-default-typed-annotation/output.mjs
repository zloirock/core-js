import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Typed parameter destructuring with a string default folds the annotation and default arms:
// `Pick<string[], "at"> = "abc"` injects both `es.array.at` and `es.string.at`, while `string = "abc"` injects only `es.string.includes`.
export function fromPick({
  at
}: Pick<string[], 'at'> = 'abc') {
  return at;
}
export function fromString({
  includes
}: string = 'abc') {
  return includes;
}