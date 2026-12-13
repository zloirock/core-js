import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.weak-map.constructor";
import "core-js/modules/es.weak-map.get-or-insert";
import "core-js/modules/es.weak-map.get-or-insert-computed";
import "core-js/modules/web.dom-collections.iterator";
// `WeakMap#set()` returns a `WeakMap`, so direct chained `.at(0)` injects no array/string polyfill.
new WeakMap().set(k, v).has(k);
new WeakMap().set(k, v).at(0);