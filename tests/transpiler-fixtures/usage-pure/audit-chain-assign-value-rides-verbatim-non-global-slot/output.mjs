import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _globalThis from "@core-js/pure/actual/global-this";
// Negative: `globalThis.noSuchSlot` is not a proven global realm object, so `.Map` stays
// attached to the assignment expression while `globalThis` itself substitutes.
let q;
// the claim needs the value to BE the global, not merely to be rooted at one: a step onto anything
// else leaves a value the source dereferences and throws on, so the member stays where it was
export const nonGlobalSlot = _nameMaybeFunction((q = _globalThis.noSuchSlot).Map);