import "core-js/modules/es.array.at";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/web.self";
// The callee can be absent. When it runs, it returns globalThis, so Array.of and the resulting array's at are
// both needed.
let mf;
if (globalThis.setTimeout) mf = () => globalThis;
export const viaMaybeUndefinedFn = mf?.()?.window?.self?.Array.of(17).at(0);