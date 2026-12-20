// `((a?.b)?.c).at(0)` nests two `ChainExpression` wrappers in ESTree/oxc (while Babel uses
// `OptionalMemberExpression`): peeling every wrapper keeps both parsers narrowing to `_atMaybeArray`.
declare const a: { b?: { c: number[] } };
((a?.b)?.c).at(0);
