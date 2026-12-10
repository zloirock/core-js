import _Array$from from "@core-js/pure/actual/array/from";
// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
(function run({
  from: _unused,
  ...rest
} = Array) {
  "my dir a";
  "my dir b";

  let from = _Array$from;
  return [from([1]), rest];
})();