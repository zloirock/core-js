import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A write rooted at a call opens the file mutation gate only for the key it writes (`groupBy`):
// `Map.groupBy` stays open, while an unrelated static (`Array.from`) keeps its array return type.
const xs = [];
function realm() {
  return globalThis;
}
realm().Map.groupBy = patch;
Array.from(xs).at(0);
Map.groupBy(xs, it => it);