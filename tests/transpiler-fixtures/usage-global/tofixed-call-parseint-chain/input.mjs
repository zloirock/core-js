// `parseInt()` narrows to number, so chained `.at(0)` injects no array/string polyfill.
parseInt("42").toFixed(2);
parseInt("42").at(0);
