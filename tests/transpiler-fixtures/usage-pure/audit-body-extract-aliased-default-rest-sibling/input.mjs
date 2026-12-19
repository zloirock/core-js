// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
function run({ from: alias = [], ...rest } = Array) {
  return [alias, rest];
}
run();
