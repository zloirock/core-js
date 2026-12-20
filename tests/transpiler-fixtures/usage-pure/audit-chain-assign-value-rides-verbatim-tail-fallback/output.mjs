import _Promise from "@core-js/pure/actual/promise/constructor";
import _self from "@core-js/pure/actual/self";
// A stored navigation value keeps assignments and rewrites inside its sequence prefix.
// Parenthesized and unparenthesized values collapse to the same backed navigation leaf.
// Plain middle hops do not invent new guards.
let q;
export const tailFallback = (q = _self, _Promise).noSuchStatic;