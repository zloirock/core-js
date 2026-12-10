import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Ordinary (`box.x`) and guarded (`C`) alias reads use disjoint constructors/statics
// (`Map.groupBy`, `Object.fromEntries`) so both `in` checks are independently observable.
function read(flag) {
  const {
    Map: M,
    Object: O
  } = globalThis;
  const box = {
    x: flag ? M : Math
  };
  const first = 'groupBy' in box.x;
  let C = O;
  if (flag) C = Math;
  return [first, 'fromEntries' in C];
}
export const result = [read(true), read(false)];