import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.push";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Usage-global injects conservatively for both `Array` and the outer-loop reassignment `Map`
// (the re-entry bail keeping the pattern native is locked by the pure twin).
const out = [];
const reentered = {
  w: Array
};
for (let round = 0; round < 2; round += 1) {
  for (const {
    from,
    of
  } of [reentered.w]) {
    reentered.w = Map;
    out.push(typeof from, typeof of);
  }
}
export { out };