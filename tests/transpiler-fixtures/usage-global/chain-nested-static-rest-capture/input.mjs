// Chained nested destructuring assignments each inject their own distinct static
// (`es.array.of` on the outer level, `es.array.from-async` on the inner level).
let of, fromAsync, rest;
const source = { w: Array, extra: 1 };
const held = ({ w: { of }, ...rest } = ({ w: { fromAsync }, ...rest } = source));
use(held === source, of(1), fromAsync([1]), rest);
