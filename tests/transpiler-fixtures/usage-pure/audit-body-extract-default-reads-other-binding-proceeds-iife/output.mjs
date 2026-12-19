import _Array$of from "@core-js/pure/actual/array/of";
// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
const seed = [0];
(function g({
  of: _unused,
  dflt = seed,
  ...rest
} = Array) {
  let of = _Array$of;
  return [of, dflt, rest];
})();