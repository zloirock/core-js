// Proxy-hop collapse drops redundant `.self` hops even across parenthesized roots or prefixes:
// all three forms collapse to `new _self.Array(3)` on both Babel and unplugin without leaving
// a residual `.self` hop.
const aliasKey = "self";
const rootParen = new (globalThis).self.Array(3);
const computedAliasRootParen = new (globalThis)[aliasKey].Array(3);
const prefixParen = new (globalThis.self).Array(3);
export { rootParen, computedAliasRootParen, prefixParen };
