import "core-js/modules/es.array.at";
import "core-js/modules/es.array.slice";
import "core-js/modules/es.array.species";
// Only the reader is passed. The unused writer must not make at
// on the result of slice request the string implementation.
export function first() {
  function format(change) {
    const keys = Object.keys({
      p: 1
    });
    change(keys);
    return keys.slice(0, 3).at(0);
  }
  function patch(keys) {
    keys.slice = () => 'xy';
  }
  function check(keys) {
    return keys.length;
  }
  return format(check);
}