// `DisposableStack#move()` returns a `DisposableStack`, so chained `.at(0)` injects no array/string polyfill.
new DisposableStack().move().at(0);
