import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A spread with no trailing static candidates enumerates nothing and injects no `es.weak-set.*`.
let tail = globalThis.tail;
const [, {
  WeakSet: WS
}] = [...tail];
export const viaNoCandidates = new WS();