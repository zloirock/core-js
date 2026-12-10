import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.to-spliced";
import "core-js/modules/es.global-this";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.find";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Global lagged-alias recovery: redeclaration narrows `M.at(0)` to Array, a `for-of` write widens
// `F.find(Boolean)` to Array+Iterator, nested-fn write widens `D.includes`, and exported `E` keeps Map statics.
var M;
({
  Map: M
} = globalThis);
var M = [1, 2];
export const r1 = M.at(0);
let F;
({
  Map: F
} = globalThis);
for (F of [globalThis.x]) {}
export const r2 = F.find(Boolean);
let D;
({
  Map: D
} = globalThis);
function outer() {
  function inner() {
    var D = 0;
    return D;
  }
  D = ['d'];
  return inner;
}
export const r3 = [D.includes('d'), outer()];
export let E;
({
  Map: E
} = globalThis);
E = [9];
export const r4 = E.toSpliced(0, 1);