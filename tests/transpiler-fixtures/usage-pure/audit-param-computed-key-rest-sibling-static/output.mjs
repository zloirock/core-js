import _Array$of from "@core-js/pure/actual/array/of";
// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
const k = 'of';
function run({
  [k]: _unused,
  ...rest
} = Array) {
  let make = _Array$of;
  return make([1]) && rest;
}
run();