import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.all-settled";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// In usage-global, a write through a selection of a pattern binding keeps the literal slot's
// static imports (including `Object.fromEntries` when `Object` has no constructor entry) alongside
// the constructor's family; the pure twin drops the named `Object.fromEntries` substitution.
const first = {
  inner: {
    C: Map
  }
};
const {
  inner: taken
} = first;
const spare = {};
const via = flag ? taken : spare;
via.C = userValue;
export const byKey = first.inner.C.groupBy([1], x => x);
const second = {
  inner: {
    C: Object
  }
};
const {
  inner: held
} = second;
const either = opener || held;
either.C = userValue;
export const entries = second.inner.C.fromEntries([]);
const third = {
  inner: {
    C: Promise
  }
};
const {
  inner: kept
} = third;
const other = {};
const unused = flag ? kept : other;
export const all = third.inner.C.allSettled([]);