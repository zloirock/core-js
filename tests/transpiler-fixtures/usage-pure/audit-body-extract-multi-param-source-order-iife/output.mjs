import _Array$from from "@core-js/pure/actual/array/from";
import _Object$keys from "@core-js/pure/actual/object/keys";
// A rest-bearing parameter with an omitted argument keeps the rest pattern on the default
// object and extracts the polyfilled static binding into the function body.
(function run({
  from: _unused,
  ...rest1
} = Array, {
  keys: _unused2,
  ...rest2
} = Object) {
  let from = _Array$from;
  let keys = _Object$keys;
  return [from([1]), keys({}), rest1, rest2];
})();