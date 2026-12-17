import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// Read the stored realm before binding the method. The native rest
// copy must exclude Array without a temporary array for the write.
const g = _globalThis;
let from, rest;
g, {} = g, from = _Array$from, {
  Array: {},
  ...rest
} = g;
use(from, rest);