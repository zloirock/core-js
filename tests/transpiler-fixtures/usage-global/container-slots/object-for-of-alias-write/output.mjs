import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Reassigning a container slot via a `for-of` alias (`x.k = Map`) injects both
// `es.object.group-by` and `es.map.group-by`.
const escapedByForOfHead = function () {
  const loopBox = {
    k: Object
  };
  for (const x of [loopBox]) x.k = Map;
  const {
    k: {
      groupBy
    }
  } = loopBox;
  return groupBy;
}();
export { escapedByForOfHead };