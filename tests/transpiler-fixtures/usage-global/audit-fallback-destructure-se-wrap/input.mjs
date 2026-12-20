// Sequence-wrapped fallback receiver `(0, cond ? Array : Iterator)` peels to the conditional tail
// and injects both `es.array.from` and `es.iterator.from` while keeping source verbatim.
const { from } = (0, cond ? Array : Iterator);
from([1, 2]);
