import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// Key edges in synth-swap / parameter extraction:
// - unresolvable `[window.k]` bails the whole synth;
// - `__proto__` on an instance receiver extracts into the body (`let { __proto__: p } = _ref`);
// - `__proto__` on a static receiver (`Array`) emits `get __proto__()` (own accessor, not prototype setter);
// - bound `Symbol.iterator` alias routes through `_getIteratorMethod`, while string `"Symbol.iterator"` stays plain;
// - folded computed keys keep their effect and property read.
export const f = function ({
  at,
  [window.k]: alias
} = [1, 2]) {
  return [at, alias];
}();
export const g = function (_ref = [1, 2]) {
  let {
    __proto__: p
  } = _ref;
  let at = _atMaybeArray(_ref);
  return [p, at];
}();
export const p = function ({
  __proto__: proto,
  from
} = (Array, {
  get __proto__() {
    return Array.__proto__;
  },
  from: _Array$from
})) {
  return [proto, from];
}();
const s = _Symbol$iterator;
export const h = function ({
  at,
  [s]: it
} = (() => {
  var _ref2;
  return _ref2 = [1, 2], {
    at: _atMaybeArray(_ref2),
    [_Symbol$iterator]: _getIteratorMethod(_ref2)
  };
})()) {
  return [at, it];
}();
export const s2 = function (_ref3 = [1, 2]) {
  let at = _atMaybeArray(_ref3);
  let {
    ["Symbol.iterator"]: x
  } = _ref3;
  return [at, x];
}();
export const s3 = function (_ref4 = void 0) {
  let _ref5 = false;
  let _ref6 = _ref4 === void 0 ? (_ref5 = true, [1, 2]) : _ref4,
    {} = _ref6,
    {
      at
    } = _ref5 ? {
      "at": _atMaybeArray(_ref6)
    } : _ref6,
    {
      [(effect(), "k")]: v
    } = _ref6;
  return [at, v];
}();
export const s4 = function (_ref7 = [1, 2]) {
  let at = _atMaybeArray(_ref7);
  let {
    ["z"]: z
  } = _ref7;
  return [at, z];
}();