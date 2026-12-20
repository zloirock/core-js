// A yielded container is filled per call, so merging `Array` and `Iterator` across call sites
// would leak `es.array.from` into the second call; each site resolves to its own argument alone.
function box(v) { return [v]; }
export const first = box(Array)[0].of(2);
export const second = box(Iterator)[0].from([1]);
