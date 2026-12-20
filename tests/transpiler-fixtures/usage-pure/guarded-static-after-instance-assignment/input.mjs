// A guarded static follows an earlier instance write in a discarded assignment, while a trailing
// native sibling (`custom`) remains in its residual destructuring assignment.
let M = Map;
if (flag) M = supplied;
let nm, method, other;
({ name: nm, groupBy: method, custom: other } = M);
use(nm, method, other);
