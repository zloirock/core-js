import "core-js/modules/es.array.concat";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.to-reversed";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.global-this";
import "core-js/modules/web.self";
// Chained optional sequence receiver (`.flat()`) and argument (`.toReversed()`) each inject
// their own distinct module alongside `concat`, `globalThis`, and `self`.
const nr = () => globalThis;
export const r = (nr().window?.self.probeGen.arr, nr().window?.self.probeGen.arr)?.flat().concat((nr().window?.self.probeGen.arr, nr().window?.self.probeGen.arr)?.toReversed() ?? []);
use(r);