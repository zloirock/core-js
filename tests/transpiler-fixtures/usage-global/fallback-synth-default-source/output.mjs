import "core-js/modules/es.object.group-by";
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
// Only undefined selects the parameter default (`Object.groupBy`); the supplied constructor (`Map.groupBy`) keeps its own arm.
export function read(pick) {
  return (({
    groupBy,
    missing = 9
  } = Object) => [groupBy([7], x => x), missing])(pick ? void 0 : globalThis.Map);
}