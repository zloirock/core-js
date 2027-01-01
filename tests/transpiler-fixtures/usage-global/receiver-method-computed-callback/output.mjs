import "core-js/modules/es.array.at";
import "core-js/modules/es.array.join";
import "core-js/modules/es.string.at";
// A callback writes through a key computed at run time. It can replace
// join with a function that returns an array, so at needs both families.
export function first() {
  function format(change) {
    const keys = Object.keys({
      p: 1
    });
    change(keys);
    return keys.join('/').at(0);
  }
  return format(keys => {
    const key = Object.keys({
      join: 1
    })[0];
    keys[key] = () => [7];
  });
}