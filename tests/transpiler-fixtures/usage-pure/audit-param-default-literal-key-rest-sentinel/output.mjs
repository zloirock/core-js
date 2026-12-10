import _Array$from from "@core-js/pure/actual/array/from";
// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
function g({
  'from': _unused,
  ...rest
} = Array) {
  let f = _Array$from;
  return [f([1]), rest];
}
g();