import _Array$from from "@core-js/pure/actual/array/from";
import _self from "@core-js/pure/actual/self";
// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
function f({
  from: _unused,
  ...rest
} = _self.Array) {
  let from = _Array$from;
  return [from, rest];
}
f();