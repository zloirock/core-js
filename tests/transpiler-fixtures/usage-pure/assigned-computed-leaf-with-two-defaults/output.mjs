import _Array$of from "@core-js/pure/actual/array/of";
// The outer default cannot replace the leaf default. The inner read still
// selects the fallback on a missing property of the supplied static.
let method;
({
  ['at']: method = 17
} = _Array$of);
use(method);