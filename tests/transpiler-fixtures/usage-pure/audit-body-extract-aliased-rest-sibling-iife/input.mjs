// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
(function run({ from: arr, ...rest } = Array) {
  return [arr([1]), rest];
})();
(function emit({ of: arrOf, ...rest } = Array) {
  return [arrOf(2, 3), rest];
})();
