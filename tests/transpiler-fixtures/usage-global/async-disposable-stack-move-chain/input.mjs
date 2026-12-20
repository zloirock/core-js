// `AsyncDisposableStack#move()` returns an `AsyncDisposableStack`, so chained `.at(0)` injects no array/string polyfill.
new AsyncDisposableStack().move().at(0);
