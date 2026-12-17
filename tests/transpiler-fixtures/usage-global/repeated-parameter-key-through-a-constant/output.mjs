import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// Both spellings read from. Only the computed occurrence opts out.
const key = 'from';
export function read({
  from: first,
  // core-js-disable-next-line
  [key]: second,
  of
} = Array) {
  return [first, second, of];
}