import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Supplying `null` does not activate the `Object` parameter default:
// only `es.map.group-by` from the non-null arm is injected, not `es.object.group-by`.
export function nullable(pick) {
  return (({
    groupBy
  } = Object) => groupBy([8], x => x))(pick ? null : globalThis.Map);
}