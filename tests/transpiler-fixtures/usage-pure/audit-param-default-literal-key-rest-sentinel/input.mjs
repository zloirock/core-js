// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
function g({ 'from': f, ...rest } = Array) {
  return [f([1]), rest];
}
g();
