// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
(function run({ from, ...rest } = Array) {
  "my dir a";
  "my dir b";
  return [from([1]), rest];
})();
