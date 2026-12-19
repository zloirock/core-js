// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
const seed = [0];
(function g({ of, dflt = seed, ...rest } = Array) {
  return [of, dflt, rest];
})();
