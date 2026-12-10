// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
const k = 'of';
function run({ [k]: make, ...rest } = Array) {
  return make([1]) && rest;
}
run();
