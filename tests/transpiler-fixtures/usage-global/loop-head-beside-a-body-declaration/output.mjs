import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.object.values";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.number.is-finite";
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
import "core-js/modules/es.weak-map.constructor";
import "core-js/modules/es.weak-map.get-or-insert";
import "core-js/modules/es.weak-map.get-or-insert-computed";
import "core-js/modules/web.dom-collections.iterator";
// Each loop head sits outside the body's `let` scope (`Map`, `Set`, `Array.of`, `Object.values`,
// `Promise`, `Number.isFinite`, `WeakMap`), while body `let WeakSet` and hoisted `var Reflect` shadow cleanly.
const src = {
  a: 1
};
function use() {/* empty */}
for (let i = new Map(); false;) {
  let Map = 1;
  use(Map, i);
}
for (let i = 0; i < new Set().size;) {
  let Set = 1;
  use(Set, i);
}
for (let i = 0; false; Array.of(1)) {
  let Array = 1;
  use(Array, i);
}
for (const value of Object.values(src)) {
  let Object = 1;
  use(Object, value);
}
for (const key in Promise) {
  let Promise = 1;
  use(Promise, key);
}
while (Number.isFinite(0) && false) {
  let Number = 1;
  use(Number);
}
do {
  let WeakMap = 1;
  use(WeakMap);
} while (new WeakMap() && false);
for (let i = 0; i < 0; i++) {
  let WeakSet = 1;
  use(new WeakSet(), i);
}
for (let i = Reflect.ownKeys(src); false;) {
  var Reflect = 1;
  use(Reflect, i);
}
export const done = true;