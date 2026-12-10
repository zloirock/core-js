import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// `((a?.b)?.c).at(0)` nests two `ChainExpression` wrappers in ESTree/oxc (while Babel uses
// `OptionalMemberExpression`): peeling every wrapper keeps both parsers narrowing to `_atMaybeArray`.
declare const a: {
  b?: {
    c: number[];
  };
};
_atMaybeArray(_ref = a?.b?.c).call(_ref, 0);