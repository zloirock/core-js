import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Cast-wrapped array-pattern target writes stay raw while an independent read of
// another method on the same receiver keeps its polyfill.
const g2: string[] = ["s"];
[g2.includes as any] = [3];
export const r7 = g2.at(0);