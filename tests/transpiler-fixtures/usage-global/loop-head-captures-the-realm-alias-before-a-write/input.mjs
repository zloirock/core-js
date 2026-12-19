// The loop captures the array holder before the body changes g.
// Global mode currently also loads the unnecessary Object.values.
let g = { Object: [1, 2] };
for (const { Object: { values } } of [g]) {
  g = globalThis;
  use(values);
}
