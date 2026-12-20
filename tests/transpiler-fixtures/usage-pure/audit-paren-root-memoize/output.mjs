import _Array$from from "@core-js/pure/actual/array/from";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2;
// Parenthesized roots in static and optional member calls peel their parens and
// memoize `getArr()` and `_ref.b` once each.
_Array$from([1, 2, 3]);
null == (_ref = getArr()) ? void 0 : _at(_ref2 = _ref.b).call(_ref2, 0);