import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A nested getter returning a plain value needs neither its object nor a call.
// Keep the direct instance helper on its result.
const at = _atMaybeArray([1, 2]);
use(at);