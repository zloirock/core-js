import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
const customFromFn = () => [9];
const customOfFn = () => [9];
(function f({
  from: _unused,
  ...rest
} = Array) {
  let from = _Array$from;
  return [from([1]), rest];
})();
(function g({
  of: _unused2,
  ...rest
} = Array) {
  let of = _Array$of;
  return [of(2), rest];
})();