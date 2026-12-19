import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.group-by";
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
// A constructor written through a nested selection or reachable logical fallback lands on every
// reachable container arm (`Map`, `Promise`, `Symbol`).
const a = {
  C: Object
};
const b = {
  C: Object
};
const c = {
  C: Object
};
const picked = flag ? other ? b : c : a;
picked.C = Map;
export const grouped = b.C.groupBy([1], x => x);
const d = {
  C: Object
};
const e = {
  C: Object
};
const f = {
  C: Object
};
const chosen = flag ? d : other ? e : f;
chosen.C = Promise;
export const settled = f.C.allSettled([]);
const g = {
  C: Object
};
const h = {
  C: Object
};
const i = {
  C: Object
};
const fallen = flag ? g : (other ? h : null) || i;
fallen.C = Symbol;
export const registered = i.C.for('a');