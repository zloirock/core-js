import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Wrapped spellings of a wrapper alias each pull their own unmasked static
// (`es.object.from-entries`, `es.object.group-by`, `es.array.of`).
const [parenElement] = [[globalThis]];
export const [{
  Object: {
    fromEntries: viaParenElement
  }
}] = parenElement;
const [parenInit] = [[globalThis]];
export const [{
  Object: {
    groupBy: viaParenInit
  }
}] = parenInit;
let seq = 0;
const [seqInit] = (seq++, [[globalThis]]);
export const [{
  Array: {
    of: viaSeqInit
  }
}] = seqInit;
export const results = [viaParenElement([["k", 1]]), viaParenInit([2], x => x), viaSeqInit(3)];