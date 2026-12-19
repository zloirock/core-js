import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Both Object.values and Map.groupBy need their modules when the
// same assignment extracts them from a conditionally assigned alias.
let g;
try {
  g = globalThis;
} catch {}
let values, groupBy;
({
  Object: {
    values
  },
  Map: {
    groupBy
  }
} = g);
use(values, groupBy);