import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// Closed calls to typed defaulted parameters narrow to the active runtime arm:
// omitting the argument injects only `es.string.at`, and passing an array injects only `es.array.includes`.
function fromPick({
  at
}: Pick<string[], 'at'> = 'abc') {
  return at;
}
function fromRecord({
  includes
}: Record<'includes', String['includes']> = 'abc') {
  return includes;
}
export const omitted = fromPick();
export const supplied = fromRecord(['a']);