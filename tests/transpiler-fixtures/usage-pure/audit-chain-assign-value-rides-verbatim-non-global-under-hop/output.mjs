import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _globalThis from "@core-js/pure/actual/global-this";
// Negative: stepping onto an unproven slot after a sequence prefix keeps `.Map` attached to the
// assignment expression while preserving the prefix's rewrite.
let q;
const arr = [1];
export const nonGlobalUnderHop = _nameMaybeFunction((q = (_atMaybeArray(arr).call(arr, 0), _globalThis).noSuchSlot).Map);