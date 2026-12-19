import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _Map from "@core-js/pure/actual/map";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// A guarded static follows an earlier instance write in a discarded assignment, while a trailing
// native sibling (`custom`) remains in its residual destructuring assignment.
let M = _Map;
if (flag) M = supplied;
let nm, method, other;
nm = _nameMaybeFunction(M);
method = M === _Map ? _Map$groupBy : M.groupBy;
({
  custom: other
} = M);
use(nm, method, other);