import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _globalThis from "@core-js/pure/actual/global-this";
// Negative: `globalThis.Math` is not a global realm object, so `(q = globalThis.Math).Map`
// keeps its `.Map` read intact instead of collapsing to the `Map` constructor entry.
let q;
export const nonGlobalObject = _nameMaybeFunction((q = _globalThis.Math).Map);