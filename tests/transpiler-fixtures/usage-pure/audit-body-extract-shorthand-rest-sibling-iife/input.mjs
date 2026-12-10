// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
(function run({ from, ...rest } = Array) {
  return [from([1]), rest];
})();
(function emit({ of, ...rest } = Array) {
  return [of(2, 3), rest];
})();
