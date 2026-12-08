// A stored navigation value keeps assignments and rewrites inside its sequence prefix.
// Parenthesized and unparenthesized values collapse to the same backed navigation leaf.
// Plain middle hops do not invent new guards.
let q;
export const tailStaticCall = (q = (Promise.resolve(2), globalThis).self.window).Array.of(7);
