import _includes from "@core-js/pure/actual/instance/includes";
var _ref;
// Single optional chain with two optional hops (`a?.b?.includes(1)`): guards `a?.b` in `_ref`
// and dispatches `_includes(_ref).call(_ref, 1)`.
null == (_ref = a?.b) ? void 0 : _includes(_ref).call(_ref, 1);