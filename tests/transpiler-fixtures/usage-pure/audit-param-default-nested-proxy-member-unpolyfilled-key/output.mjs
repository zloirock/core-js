import _Array$from from "@core-js/pure/actual/array/from";
import _self from "@core-js/pure/actual/self";
// Parameter destructuring default `globalThis.self.Array` with polyfilled `from` and unpolyfilled
// `other`: collapses the proxy hops to `_self.Array`, supplies `from: _Array$from`, and defers
// `other` via a getter `get other() { return _ref.other; }`.
function f({
  from,
  other
} = function (_ref) {
  return {
    from: _Array$from,
    get other() {
      return _ref.other;
    }
  };
}(_self.Array)) {
  return [from, other];
}
f();