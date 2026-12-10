// Chained array-wrapped destructuring assignments each inject their own unmasked static
// (`es.array.of` on the outer level, `es.array.from-async` on the inner level).
let of, fromAsync, rest;
const source = [Array];
const held = ([{ of, ...rest }] = ([{ fromAsync, ...rest }] = source));
use(held === source, of(1), fromAsync([1]), rest);
