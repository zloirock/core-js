import "core-js/modules/es.object.entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Reassignment alternatives on `in` probes recover even when the initial value is uninjectable:
// receiver (`from`), both (`groupBy`), and logical-assign (`entries`) each own their static module.
let O = {};
if (globalThis.cond) O = Array;
export const viaReceiver = 'from' in O;
let O2 = {};
let K2 = 'nonexistent';
if (globalThis.cond) {
  O2 = Map;
  K2 = 'groupBy';
}
export const viaBoth = K2 in O2;
let O3 = null;
O3 ||= Object;
export const viaLogicalAssign = 'entries' in O3;