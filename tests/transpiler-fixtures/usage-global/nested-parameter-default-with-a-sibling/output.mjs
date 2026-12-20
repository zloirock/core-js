import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.find";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.find";
// The sibling remains in order. Only a missing slot runs the factory,
// and the supplied value also needs the instance method.
export function read({
  id,
  items: {
    find
  } = loadItems(1)
}, extra) {
  return [id, find, extra];
}