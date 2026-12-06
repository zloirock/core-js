import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Adding a number to an unwritten local selects the NaN property of the container.
// The call needs Map.groupBy on targets missing that static.
let key;
const owners = {
  NaN: Map,
  undefined2: Object
};
export const group = owners[key + 2].groupBy([7], Boolean).get(true);