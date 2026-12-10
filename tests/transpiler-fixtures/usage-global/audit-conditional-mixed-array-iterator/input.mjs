// Shorthand `{ from }` destructured from `cond ? Array : Iterator` injects both
// `es.array.from` and `es.iterator.from`.
const { from } = cond ? Array : Iterator;
from([1]);
