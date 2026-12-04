import _at from "@core-js/pure/actual/instance/at";
// Each arrow guards its own call result before looking up at. Their temporary bindings have separate scopes.
const f = x => {
  var _ref;
  return null == (_ref = fn()) ? void 0 : _at(_ref).call(_ref, 0);
};
const g = y => {
  var _ref2;
  return null == (_ref2 = fn2()) ? void 0 : _at(_ref2).call(_ref2, 1);
};