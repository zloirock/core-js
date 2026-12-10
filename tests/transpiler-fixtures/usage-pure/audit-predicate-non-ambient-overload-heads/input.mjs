// Non-ambient overload heads carrying a type predicate (`TSDeclareFunction` ahead of the
// implementation `FunctionDeclaration` across Babel 7, Babel 8, and oxc) are collected by
// predicate lookup, narrowing `x.at(0)` to `_atMaybeString`.
function isStr(x: unknown): x is string;
function isStr(x: unknown): boolean;
function isStr(x: unknown) { return typeof x === "string"; }

function probe(x: unknown) {
  if (isStr(x)) return x.at(0);
  return null;
}
