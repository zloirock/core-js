import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _at from "@core-js/pure/actual/instance/at";
var _ref;
// Composed destructuring with a default directly off a call receiver `mk()`: the hop spells
// `mk()` once inside `_at(mk())`, and the outer default check + `_nameMaybeFunction` compose
// cleanly around it.
const fromCall = _nameMaybeFunction((_ref = _at(mk())) === void 0 ? {} : _ref);
export { fromCall };