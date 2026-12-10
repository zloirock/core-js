import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// An effectful IIFE-rooted proxy chain with an unresolved sibling key memoizes the receiver once
// through a function parameter and collapses `.self` to `_self.Array` (`((() => ...)(), _self).Array`).
function eff() {}
function f({
  from,
  length
} = function (_ref) {
  return {
    from: _Array$from,
    get length() {
      return _ref.length;
    }
  };
}(((() => {
  eff();
  return _globalThis;
})(), _self).Array)) {
  return [from([1]), length];
}
export { f };