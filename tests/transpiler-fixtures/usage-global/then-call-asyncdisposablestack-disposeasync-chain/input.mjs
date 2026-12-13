// `AsyncDisposableStack#disposeAsync()` returns a `Promise`, so direct chained `.at(0)` injects no array/string polyfill.
new AsyncDisposableStack().disposeAsync().then(fn);
new AsyncDisposableStack().disposeAsync().at(0);
