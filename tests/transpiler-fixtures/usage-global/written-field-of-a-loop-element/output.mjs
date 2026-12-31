import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.array.from";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.number.to-fixed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The loop can read either the original Map or a replacement written to its indexed field.
// Guard the static call in pure. A for-in head has no element to follow: the length belongs
// to the string key.
export function group(flag, other, items, pick) {
  for (const box of [[{
    C: Map
  }]]) {
    if (flag) box[0].C = other;
    use(box[0].C.groupBy(items, pick));
  }
}
export function lengths(object) {
  for (var {
    length: size
  } in object) use(size.toFixed(2));
}