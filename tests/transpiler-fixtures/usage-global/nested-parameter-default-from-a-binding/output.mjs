import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.find";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.find";
// A local default can stand in for the slot. The method still belongs
// to the supplied array when the default is skipped.
const fallback = [1];
export function read({
  items: {
    find
  } = fallback
}) {
  return find;
}