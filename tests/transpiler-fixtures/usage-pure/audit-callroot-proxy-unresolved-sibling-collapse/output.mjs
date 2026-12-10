import _Array$from from "@core-js/pure/actual/array/from";
import _Array$fromAsync from "@core-js/pure/actual/array/from-async";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// A call/IIFE-rooted proxy navigation with an unresolved sibling key collapses `.self` / `.self?.`
// to `_self.Array` and `.window` to `_globalThis.Array` while extracting each distinct static.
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
}(_self.Array)) {
  return [from([1]), length];
}
function g({
  of,
  prototype
} = function (_ref2) {
  return {
    of: _Array$of,
    get prototype() {
      return _ref2.prototype;
    }
  };
}(_globalThis.Array)) {
  return [of(1), prototype];
}
function opt({
  fromAsync,
  name
} = function (_ref3) {
  return {
    fromAsync: _Array$fromAsync,
    get name() {
      return _ref3.name;
    }
  };
}(_self.Array)) {
  return [fromAsync([1]), name];
}
export { f, g, opt };