import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _Map from "@core-js/pure/actual/map/constructor";
var _ref, _ref2, _ref3, _ref4, _ref5;
// a call whose parens hold only trivia is still a ZERO-arg call, so no separator may precede its
// arguments: taking arity from the sliced text instead of the AST emitted `.call(recv, )`, and a
// trailing comma stops the whole module from parsing on the ES5 baseline this method targets.
// one row per renderer that joins arguments after a receiver, since each renders its own separator.
const a = [[1]];
const o = {
  m: () => [[1]]
};
export const standalone = _flatMaybeArray(a).call(a) /* depth */;
export const built = new _Map();
export const claimed = _Array$from(/* nothing */);
export const combinedInner = null == (_ref = _flatMaybeArray(a)) ? void 0 : _atMaybeArray(_ref2 = _ref.call(a) /* none */).call(_ref2, 0);
export const combinedOuter = null == (_ref3 = _flatMaybeArray(a)?.call(a)) ? void 0 : _atMaybeArray(_ref3).call(_ref3);
export const guardBody = null == (_ref4 = o.m) ? void 0 : _flatMaybeArray(_ref5 = _ref4.call(o) /* none */).call(_ref5);
export const oneArg = _flatMaybeArray(a).call(a, /* depth */1);
export const optionalCall = _includesMaybeArray(a)?.call(a);
export const parenLookup = (a == null ? void 0 : _atMaybeArray(a)).call(a);
export const trailingTrivia = _atMaybeArray(a).call(a, 0 /* index */);