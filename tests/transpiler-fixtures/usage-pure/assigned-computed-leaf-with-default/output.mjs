import _Array$of from "@core-js/pure/actual/array/of";
// The static supplies the nested receiver. Keep the computed read and its fallback
// in the same assignment when the selected function lacks the property.
let method;
({
  ['at']: method = 17
} = _Array$of);
use(method);