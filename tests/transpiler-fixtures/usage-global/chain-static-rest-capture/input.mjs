// Chained destructuring assignments each inject their own distinct static (`es.array.of` on the
// outer level, `es.array.from-async` on the inner level).
let of, fromAsync, rest;
const held = ({ of, ...rest } = ({ fromAsync, ...rest } = Array));
use(held === Array, of(1), fromAsync([1]), rest);
