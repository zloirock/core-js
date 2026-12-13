import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// A const-bound computed key reads the string-valued parameter default.
// Pure reads the actual receiver; supplied arguments retain their own methods.
const KEY = 'at';
export function read({
  [KEY]: at
} = 'abc') {
  return at;
}