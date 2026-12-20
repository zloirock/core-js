import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.weak-set.constructor";
import "core-js/modules/web.dom-collections.iterator";
// `WeakSet#add()` returns a `WeakSet`, so direct chained `.at(0)` injects no array/string polyfill.
new WeakSet().add(x).has(x);
new WeakSet().add(x).at(0);