import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
(function run({
  from: _unused,
  ...rest
} = Array) {
  let arr = _Array$from;
  return [arr([1]), rest];
})();
(function emit({
  of: _unused2,
  ...rest
} = Array) {
  let arrOf = _Array$of;
  return [arrOf(2, 3), rest];
})();