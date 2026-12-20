import _Array$from from "@core-js/pure/actual/array/from";
var _ref;
// A nested container remains the result of both assignments; each read is polyfilled.
let from, rest;
const source = {
  w: Array,
  extra: 1
};
const held = (_ref = (source, {} = source, from = _Array$from, {
  w: {},
  ...rest
} = source, source), {} = _ref, from = _Array$from, {
  w: {},
  ...rest
} = _ref, _ref);
use(held === source, from([1]), rest);