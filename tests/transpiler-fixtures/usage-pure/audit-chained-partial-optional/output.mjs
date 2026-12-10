import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2;
// Partial optional chain `a.b?.c.at(-1)`: the leading non-optional `a.b` stays unguarded while
// `?.` guards the trailing `.c.at(-1)` rewrite.
null == (_ref = a.b) ? void 0 : _at(_ref2 = _ref.c).call(_ref2, -1);