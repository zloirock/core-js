import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.set.constructor";
import "core-js/modules/es.set.species";
import "core-js/modules/es.set.difference";
import "core-js/modules/es.set.intersection";
import "core-js/modules/es.set.is-disjoint-from";
import "core-js/modules/es.set.is-subset-of";
import "core-js/modules/es.set.is-superset-of";
import "core-js/modules/es.set.symmetric-difference";
import "core-js/modules/es.set.union";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.weak-set.constructor";
import "core-js/modules/web.dom-collections.iterator";
import "core-js/modules/web.self";
// A destructure consumer owns the realm value held by its lifted store; distinct constructors
// per row keep declared, assigned, and prefix-only forms independently observable.
let held,
  count = 0,
  Assigned;
const {
  Map: Declared
} = held = (count++, globalThis.self).window;
const declaredStore = held;
({
  Set: Assigned
} = held = (count++, globalThis.self).window);
const assignedStore = held;
const {
  WeakSet: PrefixOnly
} = (held = (count++, globalThis.self).window, globalThis);
export { Declared, Assigned, PrefixOnly, declaredStore, assignedStore, held, count };