import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.push";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Usage-global conservatively injects `es.array.of` when a getter returns `Array`
// (keeping the getter-backed head read native is locked by the pure twin).
const out = [];
const observed = {
  get w() {
    out.push('got');
    return Array;
  }
};
for (const {
  from,
  of
} of [observed.w]) out.push(typeof from, typeof of);
export { out };