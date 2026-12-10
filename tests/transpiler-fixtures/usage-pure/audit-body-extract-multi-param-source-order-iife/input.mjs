// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
(function run({ from, ...rest1 } = Array, { keys, ...rest2 } = Object) {
  return [from([1]), keys({}), rest1, rest2];
})();
