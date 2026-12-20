import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// The supplied slot and the fallback can both provide the receiver.
// Cover both method reads without assuming the slot is absent.
export function read(box) {
  function use({
    y: {
      at,
      includes
    } = fallback()
  } = {
    y: box.list
  }) {
    return [at, includes];
  }
  return use();
}