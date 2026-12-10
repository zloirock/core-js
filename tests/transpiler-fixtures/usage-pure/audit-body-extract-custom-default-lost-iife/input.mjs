// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
const customFromFn = () => [9];
const customOfFn = () => [9];
(function f({ from = customFromFn, ...rest } = Array) {
  return [from([1]), rest];
})();
(function g({ of = customOfFn, ...rest } = Array) {
  return [of(2), rest];
})();
