import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// When the branch runs, check the captured constructor before using
// the Array.from polyfill. Otherwise destructuring undefined must throw.
export function nestedPattern(flag) {
  if (flag) {
    var G = _globalThis;
  }
  const {
      Array: _ref
    } = G,
    from = _ref === Array ? _Array$from : _ref.from;
  return from([2]);
}