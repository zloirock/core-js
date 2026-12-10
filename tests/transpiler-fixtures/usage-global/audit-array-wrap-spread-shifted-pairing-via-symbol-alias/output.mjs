import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.async-iterator";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.symbol.to-string-tag";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.json.to-string-tag";
import "core-js/modules/es.math.to-string-tag";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A spread before an array-wrap slot makes every later element a possible slot value:
// reading `S.asyncIterator` and `S.toStringTag` injects both symbol entries (unmasked by spread).
let tail = globalThis.tail;
const [s0, {
  Symbol: S
}] = [...tail, globalThis];
export const viaSymbolAlias = [1, 2][S.asyncIterator];
export const viaTag = [1, 2][S.toStringTag];