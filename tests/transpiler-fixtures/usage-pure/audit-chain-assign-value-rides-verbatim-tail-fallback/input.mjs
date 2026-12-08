// A stored navigation value keeps assignments and rewrites inside its sequence prefix.
// Parenthesized and unparenthesized values collapse to the same backed navigation leaf.
// Plain middle hops do not invent new guards.
let q;
export const tailFallback = (q = globalThis.self.window).Promise.noSuchStatic;
