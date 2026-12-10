import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// TS instantiation expression `Map<string, number>` keeps global `Map` detection intact
// so constructing `new M()` injects the `Map` constructor family.
const M = Map<string, number>;
const map = new M();
map.entries();