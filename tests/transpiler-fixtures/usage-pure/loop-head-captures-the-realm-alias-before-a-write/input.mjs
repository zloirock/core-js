// The iterable captures the original array holder. The write in the
// body cannot supply Object.values to the loop head.
let g = { Object: [1, 2] };
for (const { Object: { values } } of [g]) {
  g = globalThis;
  use(values);
}
