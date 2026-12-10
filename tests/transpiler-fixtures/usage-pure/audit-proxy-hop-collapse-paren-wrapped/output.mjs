import _self from "@core-js/pure/actual/self";
// Proxy-hop collapse drops redundant `.self` hops even across parenthesized roots or prefixes:
// all three forms collapse to `new _self.Array(3)` on both Babel and unplugin without leaving
// a residual `.self` hop.
const aliasKey = "self";
const rootParen = new _self.Array(3);
const computedAliasRootParen = new _self.Array(3);
const prefixParen = new _self.Array(3);
export { rootParen, computedAliasRootParen, prefixParen };