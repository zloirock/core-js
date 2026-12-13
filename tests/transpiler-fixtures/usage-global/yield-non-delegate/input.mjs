// Plain `yield` in `async function*` injects async-generator runtime (`es.symbol.async-iterator`, `es.promise.*`) without `yield*` delegation iterators.
async function* f() {
  yield 1;
}
