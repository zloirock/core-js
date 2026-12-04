// Awaiting a generator object yields that object. The array returned on iterator completion cannot type the
// generator's own at read.
function* gen() {
  yield 1;
  return [1, 2, 3];
}
async function probe() {
  (await gen()).at(0);
}
probe();
