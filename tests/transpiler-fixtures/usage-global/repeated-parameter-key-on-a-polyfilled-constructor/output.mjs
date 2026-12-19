import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The native slot must not come from the constructor polyfill.
// The enabled read still needs its own polyfill.
export function read({
  groupBy: first,
  // core-js-disable-next-line
  groupBy: second
} = Map) {
  return [first, second];
}