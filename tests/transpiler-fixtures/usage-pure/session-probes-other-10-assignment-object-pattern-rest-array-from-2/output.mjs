import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// Assign the static and the rest inside the block. The outer rest stays untouched.
const rest = [];
{
  let from, rest;
  from = _Array$from, {
    Array: {},
    ...rest
  } = _globalThis;
  use(from, rest);
}