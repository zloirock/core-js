import "core-js/modules/es.array.at";
import "core-js/modules/es.array.slice";
import "core-js/modules/es.array.species";
import "core-js/modules/es.string.at";
// A callback can replace slice on the array returned by Object.keys.
// The replacement returns a string, so at needs both receiver families.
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
  return format(patch);
}