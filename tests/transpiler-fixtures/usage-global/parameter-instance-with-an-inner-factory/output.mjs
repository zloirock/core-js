import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.find";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.find";
// The factory supplies a missing slot. A supplied slot needs the same method
// without calling the factory.
export function read({
  items: {
    find
  } = loadItems()
}) {
  return find;
}