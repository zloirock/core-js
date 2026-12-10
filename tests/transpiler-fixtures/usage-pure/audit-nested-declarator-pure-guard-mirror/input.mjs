// A pure `&&`-guarded declarator init with an unknown runtime condition (`globalThis.flag`)
// preserves `m &&` ahead of the mirrored `{ Array: { from: _Array$from } }` literal.
const m = globalThis.flag;
const { Array: { from } } = m && globalThis;
from([1]);
